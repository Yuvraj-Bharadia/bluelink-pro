
create extension if not exists btree_gist;

-- ENUMS
do $$ begin create type public.calendar_entry_kind as enum ('booking','external','block'); exception when duplicate_object then null; end $$;
do $$ begin create type public.request_status as enum ('pending','accepted','declined','cancelled','expired'); exception when duplicate_object then null; end $$;

-- CALENDAR ENTRIES
create table if not exists public.calendar_entries (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(user_id) on delete cascade,
  kind public.calendar_entry_kind not null default 'external',
  title text not null,
  service_label text,
  customer_name text,
  location_text text,
  notes text,
  source text not null default 'platform',
  booking_id uuid references public.bookings(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_entries_time_valid check (ends_at > starts_at),
  constraint calendar_entries_no_overlap exclude using gist (
    worker_id with =, tstzrange(starts_at, ends_at, '[)') with &&
  )
);
create index if not exists calendar_entries_worker_time_idx on public.calendar_entries(worker_id, starts_at);

grant select, insert, update, delete on public.calendar_entries to authenticated;
grant select on public.calendar_entries to anon;
grant all on public.calendar_entries to service_role;
alter table public.calendar_entries enable row level security;

create policy "calendar own manage" on public.calendar_entries for all to authenticated
  using (worker_id = auth.uid() or public.is_admin(auth.uid()))
  with check (worker_id = auth.uid() or public.is_admin(auth.uid()));
create policy "calendar public busy read" on public.calendar_entries for select to anon, authenticated using (true);

create trigger touch_calendar_entries before update on public.calendar_entries
  for each row execute function public.tg_touch_updated_at();

-- SERVICE AREAS
create table if not exists public.service_areas (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(user_id) on delete cascade,
  name text not null,
  lat double precision not null,
  lng double precision not null,
  radius_km numeric not null default 10,
  is_home_base boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists service_areas_worker_idx on public.service_areas(worker_id);
grant select, insert, update, delete on public.service_areas to authenticated;
grant select on public.service_areas to anon;
grant all on public.service_areas to service_role;
alter table public.service_areas enable row level security;
create policy "areas public read" on public.service_areas for select to anon, authenticated using (true);
create policy "areas own manage" on public.service_areas for all to authenticated
  using (worker_id = auth.uid()) with check (worker_id = auth.uid());

-- CUSTOM SKILLS
create table if not exists public.worker_custom_skills (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(user_id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (worker_id, name)
);
grant select, insert, update, delete on public.worker_custom_skills to authenticated;
grant select on public.worker_custom_skills to anon;
grant all on public.worker_custom_skills to service_role;
alter table public.worker_custom_skills enable row level security;
create policy "custom skills public read" on public.worker_custom_skills for select to anon, authenticated using (true);
create policy "custom skills own manage" on public.worker_custom_skills for all to authenticated
  using (worker_id = auth.uid()) with check (worker_id = auth.uid());

-- WHATSAPP CONTACT (private storage + public flag)
alter table public.workers add column if not exists whatsapp_public boolean not null default false;
alter table public.workers add column if not exists service_radius_km numeric not null default 15;

create table if not exists public.worker_contacts (
  worker_id uuid primary key references public.workers(user_id) on delete cascade,
  whatsapp_number text,
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.worker_contacts to authenticated;
grant all on public.worker_contacts to service_role;
alter table public.worker_contacts enable row level security;
create policy "contacts own manage" on public.worker_contacts for all to authenticated
  using (worker_id = auth.uid() or public.is_admin(auth.uid()))
  with check (worker_id = auth.uid() or public.is_admin(auth.uid()));

create or replace function public.get_public_whatsapp(_worker uuid)
returns text language sql stable security definer set search_path = public as $$
  select c.whatsapp_number from public.worker_contacts c
  join public.workers w on w.user_id = c.worker_id
  where c.worker_id = _worker and w.whatsapp_public = true
$$;
grant execute on function public.get_public_whatsapp(uuid) to anon, authenticated;

-- BOOKING REQUESTS
create table if not exists public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(user_id) on delete cascade,
  client_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id),
  service_label text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  message text,
  location_text text,
  status public.request_status not null default 'pending',
  booking_id uuid references public.bookings(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint booking_requests_time_valid check (ends_at > starts_at)
);
create index if not exists booking_requests_worker_idx on public.booking_requests(worker_id, status, starts_at);
create index if not exists booking_requests_client_idx on public.booking_requests(client_id, created_at desc);

grant select, insert, update, delete on public.booking_requests to authenticated;
grant all on public.booking_requests to service_role;
alter table public.booking_requests enable row level security;

create policy "requests participants read" on public.booking_requests for select to authenticated
  using (client_id = auth.uid() or worker_id = auth.uid() or public.is_admin(auth.uid()));
create policy "requests client create" on public.booking_requests for insert to authenticated
  with check (client_id = auth.uid() and starts_at > now());
create policy "requests participants update" on public.booking_requests for update to authenticated
  using (client_id = auth.uid() or worker_id = auth.uid())
  with check (client_id = auth.uid() or worker_id = auth.uid());

create trigger touch_booking_requests before update on public.booking_requests
  for each row execute function public.tg_touch_updated_at();

-- reject a request that overlaps an existing calendar entry
create or replace function public.tg_request_slot_free()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (
    select 1 from public.calendar_entries ce
    where ce.worker_id = NEW.worker_id
      and tstzrange(ce.starts_at, ce.ends_at, '[)') && tstzrange(NEW.starts_at, NEW.ends_at, '[)')
  ) then
    raise exception 'That time slot is no longer available';
  end if;
  return NEW;
end $$;
create trigger booking_requests_slot_free before insert on public.booking_requests
  for each row execute function public.tg_request_slot_free();

-- accepting a request creates the booking + calendar entry
create or replace function public.tg_request_accept()
returns trigger language plpgsql security definer set search_path = public as $$
declare new_booking uuid;
begin
  if NEW.status = 'accepted' and OLD.status <> 'accepted' then
    if auth.uid() is distinct from NEW.worker_id then
      raise exception 'Only the worker can accept this request';
    end if;
    insert into public.bookings (client_id, worker_id, category_id, status, scheduled_start, scheduled_end, notes)
      values (NEW.client_id, NEW.worker_id, NEW.category_id, 'accepted', NEW.starts_at, NEW.ends_at, NEW.message)
      returning id into new_booking;
    NEW.booking_id := new_booking;
    insert into public.calendar_entries (worker_id, kind, title, service_label, booking_id, starts_at, ends_at, location_text, source)
      values (NEW.worker_id, 'booking', coalesce(NEW.service_label, 'Booking'), NEW.service_label, new_booking, NEW.starts_at, NEW.ends_at, NEW.location_text, 'platform');
  end if;
  return NEW;
end $$;
create trigger booking_requests_accept before update on public.booking_requests
  for each row execute function public.tg_request_accept();

-- cancelled/refunded bookings free the calendar
create or replace function public.tg_booking_release_calendar()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if NEW.status in ('cancelled','rejected','refunded') then
    delete from public.calendar_entries where booking_id = NEW.id;
  end if;
  return NEW;
end $$;
create trigger bookings_release_calendar after update on public.bookings
  for each row execute function public.tg_booking_release_calendar();

-- REVIEWS: one per booking, mark booking reviewed, refresh worker rating
alter table public.bookings add column if not exists is_reviewed boolean not null default false;
create unique index if not exists reviews_booking_unique on public.reviews(booking_id);

create or replace function public.tg_review_after()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.bookings set is_reviewed = true where id = NEW.booking_id;
  update public.workers w set
    rating_avg = coalesce((select round(avg(r.rating_overall)::numeric, 2) from public.reviews r where r.worker_id = NEW.worker_id), 0),
    rating_count = (select count(*) from public.reviews r where r.worker_id = NEW.worker_id)
  where w.user_id = NEW.worker_id;
  return NEW;
end $$;
create trigger reviews_after_insert after insert on public.reviews
  for each row execute function public.tg_review_after();

-- only the client of a COMPLETED booking may review it
create or replace function public.tg_review_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.bookings b
    where b.id = NEW.booking_id and b.client_id = auth.uid()
      and b.worker_id = NEW.worker_id and b.status = 'completed'
  ) then
    raise exception 'You can only review your own completed bookings';
  end if;
  NEW.client_id := auth.uid();
  return NEW;
end $$;
create trigger reviews_guard before insert on public.reviews
  for each row execute function public.tg_review_guard();

-- REALTIME
alter publication supabase_realtime add table public.calendar_entries;
alter publication supabase_realtime add table public.booking_requests;

-- CATEGORY TREE
create unique index if not exists categories_slug_unique on public.categories(slug);

insert into public.categories (name, slug, icon, sort_order) values
  ('Academic Tutoring','academic-tutoring','GraduationCap',1),
  ('Childcare & Family','childcare-family','Baby',2),
  ('Pets','pets','Dog',3),
  ('Care & Personal Assistance','care-assistance','HeartHandshake',4),
  ('Events','events','PartyPopper',5),
  ('Creative & Media','creative-media','Camera',6),
  ('Admin & Virtual','admin-virtual','Laptop',7),
  ('Delivery & Errands','delivery-errands','Bike',8),
  ('Home Services','home-services','Home',9),
  ('Tech Support','tech-support','MonitorSmartphone',10),
  ('Lessons & Coaching','lessons-coaching','Music',11),
  ('Professional Services','professional-services','Briefcase',12)
on conflict (slug) do nothing;

insert into public.categories (name, slug, parent_category_id, sort_order)
select v.name, v.slug, p.id, v.ord
from (values
  ('Mathematics','maths-tutoring','academic-tutoring',1),
  ('Physics','physics-tutoring','academic-tutoring',2),
  ('Chemistry','chemistry-tutoring','academic-tutoring',3),
  ('Biology','biology-tutoring','academic-tutoring',4),
  ('English','english-tutoring','academic-tutoring',5),
  ('Arabic','arabic-tutoring','academic-tutoring',6),
  ('Languages','languages-tutoring','academic-tutoring',7),
  ('Computer Science','cs-tutoring','academic-tutoring',8),
  ('Business Studies','business-tutoring','academic-tutoring',9),
  ('Accounting','accounting-tutoring','academic-tutoring',10),
  ('Economics','economics-tutoring','academic-tutoring',11),
  ('Exam Preparation','exam-prep','academic-tutoring',12),
  ('Homework Assistance','homework-help','academic-tutoring',13),
  ('Research Assistance','research-assistance','academic-tutoring',14),
  ('Babysitting','babysitting','childcare-family',1),
  ('Childcare','childcare','childcare-family',2),
  ('House Sitting','house-sitting','childcare-family',3),
  ('Pet Sitting','pet-sitting','pets',1),
  ('Dog Walking','dog-walking','pets',2),
  ('Elderly Assistance','elderly-assistance','care-assistance',1),
  ('Personal Assistance','personal-assistance','care-assistance',2),
  ('Shopping Assistance','shopping-assistance','care-assistance',3),
  ('Event Assistance','event-assistance','events',1),
  ('Event Staffing','event-staffing','events',2),
  ('Photography','photography','creative-media',1),
  ('Videography','videography','creative-media',2),
  ('Graphic Design','graphic-design','creative-media',3),
  ('Web Design','web-design','creative-media',4),
  ('Social Media Management','social-media','creative-media',5),
  ('Content Creation','content-creation','creative-media',6),
  ('Translation','translation','admin-virtual',1),
  ('Data Entry','data-entry','admin-virtual',2),
  ('Administrative Assistance','admin-assistance','admin-virtual',3),
  ('Virtual Assistance','virtual-assistance','admin-virtual',4),
  ('Customer Service','customer-service','admin-virtual',5),
  ('Delivery & Errands','delivery','delivery-errands',1),
  ('Moving Assistance','moving-assistance','delivery-errands',2),
  ('Driving Assistance','driving-assistance','delivery-errands',3),
  ('Cleaning','cleaning-service','home-services',1),
  ('Gardening','gardening','home-services',2),
  ('Handyman / General Help','handyman','home-services',3),
  ('Tech Support','tech-support-general','tech-support',1),
  ('Computer Setup','computer-setup','tech-support',2),
  ('Phone & Device Setup','device-setup','tech-support',3),
  ('Fitness Coaching','fitness-coaching','lessons-coaching',1),
  ('Music Lessons','music-lessons','lessons-coaching',2),
  ('Art Lessons','art-lessons','lessons-coaching',3),
  ('Marketing Assistance','marketing-assistance','professional-services',1),
  ('Sales Assistance','sales-assistance','professional-services',2),
  ('Freelance Professional Services','freelance-professional','professional-services',3)
) as v(name, slug, parent_slug, ord)
join public.categories p on p.slug = v.parent_slug
on conflict (slug) do nothing;
