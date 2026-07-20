
-- =========================================================
-- ENUMS
-- =========================================================
create type public.app_role as enum ('client','worker','admin');
create type public.verification_status as enum ('unverified','pending','verified','rejected');
create type public.document_type as enum ('id','police_clearance','certificate','license','resume');
create type public.document_status as enum ('pending','approved','rejected');
create type public.booking_status as enum (
  'pending','accepted','rejected','worker_on_the_way','arrived',
  'in_progress','completed','cancelled','refunded'
);
create type public.payment_method as enum ('card','apple_pay','google_pay','wallet','cash');
create type public.payment_status as enum ('pending','held_escrow','released','refunded','failed');
create type public.wallet_tx_type as enum ('credit','debit','withdrawal','referral_bonus');
create type public.message_type as enum ('text','image','document','voice','location','booking_card');
create type public.call_status as enum ('pending','accepted','declined','ended');
create type public.dispute_status as enum ('open','under_review','resolved');
create type public.discount_type as enum ('percent','fixed');

-- =========================================================
-- PROFILES + ROLES
-- =========================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  phone text,
  full_name text,
  avatar_url text,
  is_active boolean not null default true,
  locale text not null default 'en',
  dark_mode boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select on public.profiles to anon; -- public worker profile display uses profiles too
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

-- security-definer role checker (avoids RLS recursion)
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists(select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_admin(_uid uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select public.has_role(_uid, 'admin') $$;

-- profiles policies
create policy "profiles self read"       on public.profiles for select to authenticated using (auth.uid() = id or public.is_admin(auth.uid()));
create policy "profiles public read"     on public.profiles for select to anon using (true);
create policy "profiles self update"     on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles self insert"     on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "profiles admin all"       on public.profiles for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- user_roles: readable by owner + admin; writable only by service_role/admin
create policy "roles self read"          on public.user_roles for select to authenticated using (auth.uid() = user_id or public.is_admin(auth.uid()));
create policy "roles admin write"        on public.user_roles for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- =========================================================
-- CLIENTS + WORKERS
-- =========================================================
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  label text,
  line1 text not null,
  line2 text,
  city text,
  lat double precision,
  lng double precision,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.addresses(owner_id);

create table public.clients (
  user_id uuid primary key references auth.users(id) on delete cascade,
  default_address_id uuid references public.addresses(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.workers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  gender text,
  age int,
  nationality text,
  bio text,
  years_experience int not null default 0,
  hourly_rate numeric(10,2),
  daily_rate numeric(10,2),
  languages text[] not null default '{}',
  verification_status public.verification_status not null default 'unverified',
  trust_score numeric(4,2) not null default 0,
  profile_completion_pct int not null default 0,
  current_lat double precision,
  current_lng double precision,
  response_time_minutes_avg numeric(6,2),
  is_available_now boolean not null default false,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.workers(current_lat, current_lng);
create index on public.workers(is_available_now);
create index on public.workers(verification_status);

grant select, insert, update, delete on public.addresses to authenticated;
grant all on public.addresses to service_role;
grant select, insert, update, delete on public.clients to authenticated;
grant all on public.clients to service_role;
grant select, insert, update, delete on public.workers to authenticated;
grant all on public.workers to service_role;
grant select on public.workers to anon; -- public worker profile pages

alter table public.addresses enable row level security;
alter table public.clients   enable row level security;
alter table public.workers   enable row level security;

create policy "addr owner all" on public.addresses for all to authenticated
  using (auth.uid() = owner_id or public.is_admin(auth.uid()))
  with check (auth.uid() = owner_id or public.is_admin(auth.uid()));

create policy "client self all" on public.clients for all to authenticated
  using (auth.uid() = user_id or public.is_admin(auth.uid()))
  with check (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "worker public read"  on public.workers for select to anon using (true);
create policy "worker auth read"    on public.workers for select to authenticated using (true);
create policy "worker self write"   on public.workers for insert to authenticated with check (auth.uid() = user_id);
create policy "worker self update"  on public.workers for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "worker admin all"    on public.workers for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- =========================================================
-- CATEGORIES / SKILLS / PORTFOLIO / DOCUMENTS
-- =========================================================
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  icon text,
  parent_category_id uuid references public.categories(id) on delete set null,
  sort_order int not null default 0
);
create table public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);
create table public.worker_categories (
  worker_id uuid not null references public.workers(user_id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (worker_id, category_id)
);
create index on public.worker_categories(category_id);
create table public.worker_skills (
  worker_id uuid not null references public.workers(user_id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  primary key (worker_id, skill_id)
);
create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(user_id) on delete cascade,
  image_url text not null,
  caption text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.portfolio_items(worker_id);

create table public.worker_documents (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(user_id) on delete cascade,
  type public.document_type not null,
  file_url text not null,
  status public.document_status not null default 'pending',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);
create index on public.worker_documents(worker_id);

grant select on public.categories to anon, authenticated;
grant all on public.categories to service_role;
grant select on public.skills to anon, authenticated;
grant all on public.skills to service_role;
grant select on public.worker_categories to anon, authenticated;
grant insert, update, delete on public.worker_categories to authenticated;
grant all on public.worker_categories to service_role;
grant select on public.worker_skills to anon, authenticated;
grant insert, update, delete on public.worker_skills to authenticated;
grant all on public.worker_skills to service_role;
grant select on public.portfolio_items to anon, authenticated;
grant insert, update, delete on public.portfolio_items to authenticated;
grant all on public.portfolio_items to service_role;
grant select, insert, update, delete on public.worker_documents to authenticated;
grant all on public.worker_documents to service_role;

alter table public.categories        enable row level security;
alter table public.skills            enable row level security;
alter table public.worker_categories enable row level security;
alter table public.worker_skills     enable row level security;
alter table public.portfolio_items   enable row level security;
alter table public.worker_documents  enable row level security;

create policy "cat public read"  on public.categories       for select to anon, authenticated using (true);
create policy "cat admin write"  on public.categories       for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "skill public read" on public.skills          for select to anon, authenticated using (true);
create policy "skill admin write" on public.skills          for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "wc public read"   on public.worker_categories for select to anon, authenticated using (true);
create policy "wc self write"    on public.worker_categories for all to authenticated using (auth.uid() = worker_id) with check (auth.uid() = worker_id);

create policy "ws public read"   on public.worker_skills for select to anon, authenticated using (true);
create policy "ws self write"    on public.worker_skills for all to authenticated using (auth.uid() = worker_id) with check (auth.uid() = worker_id);

create policy "port public read" on public.portfolio_items for select to anon, authenticated using (true);
create policy "port self write"  on public.portfolio_items for all to authenticated using (auth.uid() = worker_id) with check (auth.uid() = worker_id);

-- documents: private to worker + admin only
create policy "doc owner read"   on public.worker_documents for select to authenticated using (auth.uid() = worker_id or public.is_admin(auth.uid()));
create policy "doc owner write"  on public.worker_documents for insert to authenticated with check (auth.uid() = worker_id);
create policy "doc owner update" on public.worker_documents for update to authenticated using (auth.uid() = worker_id or public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()) or auth.uid() = worker_id);
create policy "doc admin all"    on public.worker_documents for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- =========================================================
-- AVAILABILITY
-- =========================================================
create table public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(user_id) on delete cascade,
  day_of_week int not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  is_recurring boolean not null default true
);
create index on public.availability_rules(worker_id);

create table public.availability_exceptions (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(user_id) on delete cascade,
  date date not null,
  is_blocked boolean not null default true,
  reason text
);
create index on public.availability_exceptions(worker_id, date);

grant select on public.availability_rules to anon, authenticated;
grant insert, update, delete on public.availability_rules to authenticated;
grant all on public.availability_rules to service_role;
grant select on public.availability_exceptions to anon, authenticated;
grant insert, update, delete on public.availability_exceptions to authenticated;
grant all on public.availability_exceptions to service_role;

alter table public.availability_rules enable row level security;
alter table public.availability_exceptions enable row level security;
create policy "avr public read" on public.availability_rules for select to anon, authenticated using (true);
create policy "avr self write"  on public.availability_rules for all to authenticated using (auth.uid() = worker_id) with check (auth.uid() = worker_id);
create policy "ave public read" on public.availability_exceptions for select to anon, authenticated using (true);
create policy "ave self write"  on public.availability_exceptions for all to authenticated using (auth.uid() = worker_id) with check (auth.uid() = worker_id);

-- =========================================================
-- BOOKINGS + STATUS HISTORY (with state machine trigger)
-- =========================================================
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users(id) on delete cascade,
  worker_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  status public.booking_status not null default 'pending',
  scheduled_start timestamptz not null,
  scheduled_end   timestamptz not null,
  address_id uuid references public.addresses(id) on delete set null,
  notes text,
  photo_urls text[] not null default '{}',
  price_estimate numeric(10,2),
  price_final numeric(10,2),
  is_instant_booking boolean not null default false,
  is_emergency boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.bookings(client_id);
create index on public.bookings(worker_id);
create index on public.bookings(status);
create index on public.bookings(scheduled_start);

create table public.booking_status_history (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  status public.booking_status not null,
  changed_at timestamptz not null default now(),
  changed_by uuid references auth.users(id) on delete set null,
  note text
);
create index on public.booking_status_history(booking_id);

grant select, insert, update on public.bookings to authenticated;
grant all on public.bookings to service_role;
grant select, insert on public.booking_status_history to authenticated;
grant all on public.booking_status_history to service_role;

alter table public.bookings enable row level security;
alter table public.booking_status_history enable row level security;

create policy "booking participants read" on public.bookings for select to authenticated
  using (auth.uid() in (client_id, worker_id) or public.is_admin(auth.uid()));
create policy "booking client insert" on public.bookings for insert to authenticated
  with check (auth.uid() = client_id);
create policy "booking participants update" on public.bookings for update to authenticated
  using (auth.uid() in (client_id, worker_id) or public.is_admin(auth.uid()))
  with check (auth.uid() in (client_id, worker_id) or public.is_admin(auth.uid()));
create policy "booking admin all" on public.bookings for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "bsh participants read" on public.booking_status_history for select to authenticated
  using (exists (select 1 from public.bookings b where b.id = booking_id and (auth.uid() in (b.client_id, b.worker_id) or public.is_admin(auth.uid()))));
create policy "bsh insert via trigger" on public.booking_status_history for insert to authenticated with check (true);

-- Booking state machine + history trigger
create or replace function public.enforce_booking_transition()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  allowed boolean := false;
  actor uuid := auth.uid();
begin
  if TG_OP = 'INSERT' then
    insert into public.booking_status_history(booking_id, status, changed_by)
      values (NEW.id, NEW.status, actor);
    return NEW;
  end if;

  if NEW.status = OLD.status then
    return NEW;
  end if;

  -- allowed transitions
  allowed := case OLD.status
    when 'pending' then NEW.status in ('accepted','rejected','cancelled')
    when 'accepted' then NEW.status in ('worker_on_the_way','cancelled')
    when 'worker_on_the_way' then NEW.status in ('arrived','cancelled')
    when 'arrived' then NEW.status in ('in_progress','cancelled')
    when 'in_progress' then NEW.status in ('completed','cancelled')
    when 'completed' then NEW.status = 'refunded' and public.is_admin(actor)
    else false
  end;

  if not allowed then
    raise exception 'Illegal booking transition: % -> %', OLD.status, NEW.status;
  end if;

  insert into public.booking_status_history(booking_id, status, changed_by)
    values (NEW.id, NEW.status, actor);
  NEW.updated_at := now();
  return NEW;
end $$;

create trigger bookings_state_machine
before insert or update of status on public.bookings
for each row execute function public.enforce_booking_transition();

-- =========================================================
-- PAYMENTS / INVOICES / WALLETS
-- =========================================================
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  client_id uuid not null references auth.users(id) on delete cascade,
  worker_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(10,2) not null,
  platform_fee numeric(10,2) not null default 0,
  worker_payout numeric(10,2) not null default 0,
  method public.payment_method not null,
  status public.payment_status not null default 'pending',
  stripe_payment_intent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.payments(booking_id);
create index on public.payments(client_id);
create index on public.payments(worker_id);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  payment_id uuid references public.payments(id) on delete set null,
  pdf_url text,
  issued_at timestamptz not null default now()
);

create table public.wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance numeric(12,2) not null default 0,
  updated_at timestamptz not null default now()
);

create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets(user_id) on delete cascade,
  type public.wallet_tx_type not null,
  amount numeric(12,2) not null,
  related_booking_id uuid references public.bookings(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.wallet_transactions(wallet_id);

grant select, insert, update on public.payments to authenticated;
grant all on public.payments to service_role;
grant select, insert on public.invoices to authenticated;
grant all on public.invoices to service_role;
grant select, insert, update on public.wallets to authenticated;
grant all on public.wallets to service_role;
grant select, insert on public.wallet_transactions to authenticated;
grant all on public.wallet_transactions to service_role;

alter table public.payments enable row level security;
alter table public.invoices enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_transactions enable row level security;

create policy "payments participants read" on public.payments for select to authenticated
  using (auth.uid() in (client_id, worker_id) or public.is_admin(auth.uid()));
create policy "payments client insert"     on public.payments for insert to authenticated
  with check (auth.uid() = client_id);
create policy "payments admin all"         on public.payments for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "inv participants read" on public.invoices for select to authenticated
  using (exists(select 1 from public.bookings b where b.id = booking_id and (auth.uid() in (b.client_id, b.worker_id) or public.is_admin(auth.uid()))));
create policy "inv admin all" on public.invoices for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "wallet self read" on public.wallets for select to authenticated using (auth.uid() = user_id or public.is_admin(auth.uid()));
create policy "wallet admin all" on public.wallets for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "wtx self read"    on public.wallet_transactions for select to authenticated using (auth.uid() = wallet_id or public.is_admin(auth.uid()));
create policy "wtx admin all"    on public.wallet_transactions for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- =========================================================
-- REVIEWS
-- =========================================================
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  client_id uuid not null references auth.users(id) on delete cascade,
  worker_id uuid not null references auth.users(id) on delete cascade,
  rating_overall int not null check (rating_overall between 1 and 5),
  rating_cleanliness int check (rating_cleanliness between 1 and 5),
  rating_professionalism int check (rating_professionalism between 1 and 5),
  rating_punctuality int check (rating_punctuality between 1 and 5),
  rating_communication int check (rating_communication between 1 and 5),
  comment text,
  worker_reply text,
  created_at timestamptz not null default now()
);
create index on public.reviews(worker_id);

grant select on public.reviews to anon, authenticated;
grant insert, update on public.reviews to authenticated;
grant all on public.reviews to service_role;

alter table public.reviews enable row level security;
create policy "reviews public read" on public.reviews for select to anon, authenticated using (true);
create policy "reviews client insert" on public.reviews for insert to authenticated
  with check (
    auth.uid() = client_id and exists(
      select 1 from public.bookings b
      where b.id = booking_id and b.client_id = auth.uid() and b.status = 'completed'
    )
  );
create policy "reviews worker reply" on public.reviews for update to authenticated
  using (auth.uid() = worker_id) with check (auth.uid() = worker_id);
create policy "reviews admin all" on public.reviews for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- =========================================================
-- CONVERSATIONS + MESSAGES
-- =========================================================
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users(id) on delete cascade,
  worker_id uuid not null references auth.users(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (client_id, worker_id, booking_id)
);
create index on public.conversations(client_id);
create index on public.conversations(worker_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  type public.message_type not null default 'text',
  content text,
  file_url text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index on public.messages(conversation_id, created_at desc);

grant select, insert, update on public.conversations to authenticated;
grant all on public.conversations to service_role;
grant select, insert, update on public.messages to authenticated;
grant all on public.messages to service_role;

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create policy "conv participants read" on public.conversations for select to authenticated
  using (auth.uid() in (client_id, worker_id) or public.is_admin(auth.uid()));
create policy "conv participants insert" on public.conversations for insert to authenticated
  with check (auth.uid() in (client_id, worker_id));
create policy "msg participants read" on public.messages for select to authenticated
  using (exists(select 1 from public.conversations c where c.id = conversation_id and (auth.uid() in (c.client_id, c.worker_id) or public.is_admin(auth.uid()))));
create policy "msg participants insert" on public.messages for insert to authenticated
  with check (
    auth.uid() = sender_id and exists(
      select 1 from public.conversations c
      where c.id = conversation_id and auth.uid() in (c.client_id, c.worker_id)
    )
  );
create policy "msg participants update" on public.messages for update to authenticated
  using (exists(select 1 from public.conversations c where c.id = conversation_id and auth.uid() in (c.client_id, c.worker_id)));

-- =========================================================
-- FAVORITES / CALL REQUESTS / NOTIFICATIONS / DISPUTES / ADMIN LOGS / COUPONS / REFERRALS
-- =========================================================
create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users(id) on delete cascade,
  worker_id uuid not null references public.workers(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (client_id, worker_id)
);
grant select, insert, delete on public.favorites to authenticated;
grant all on public.favorites to service_role;
alter table public.favorites enable row level security;
create policy "fav self all" on public.favorites for all to authenticated
  using (auth.uid() = client_id) with check (auth.uid() = client_id);

create table public.call_requests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete cascade,
  status public.call_status not null default 'pending',
  channel_token text,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.call_requests to authenticated;
grant all on public.call_requests to service_role;
alter table public.call_requests enable row level security;
create policy "call participants read" on public.call_requests for select to authenticated
  using (
    requested_by = auth.uid()
    or exists(select 1 from public.bookings b where b.id = booking_id and auth.uid() in (b.client_id, b.worker_id))
    or exists(select 1 from public.conversations c where c.id = conversation_id and auth.uid() in (c.client_id, c.worker_id))
    or public.is_admin(auth.uid())
  );
create policy "call participants write" on public.call_requests for insert to authenticated with check (auth.uid() = requested_by);
create policy "call participants update" on public.call_requests for update to authenticated using (
  requested_by = auth.uid()
  or exists(select 1 from public.bookings b where b.id = booking_id and auth.uid() in (b.client_id, b.worker_id))
  or public.is_admin(auth.uid())
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  is_read boolean not null default false,
  related_entity_type text,
  related_entity_id uuid,
  created_at timestamptz not null default now()
);
create index on public.notifications(user_id, created_at desc);
grant select, update on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "notif self read" on public.notifications for select to authenticated using (auth.uid() = user_id);
create policy "notif self update" on public.notifications for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notif admin all" on public.notifications for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create table public.reports_disputes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  raised_by uuid not null references auth.users(id) on delete cascade,
  reason text not null,
  evidence_urls text[] not null default '{}',
  status public.dispute_status not null default 'open',
  resolution_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert on public.reports_disputes to authenticated;
grant all on public.reports_disputes to service_role;
alter table public.reports_disputes enable row level security;
create policy "disp raiser read" on public.reports_disputes for select to authenticated
  using (raised_by = auth.uid() or public.is_admin(auth.uid()));
create policy "disp raiser insert" on public.reports_disputes for insert to authenticated
  with check (auth.uid() = raised_by);
create policy "disp admin all" on public.reports_disputes for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create table public.admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users(id) on delete set null,
  action text not null,
  target_type text,
  target_id uuid,
  created_at timestamptz not null default now()
);
grant select, insert on public.admin_logs to authenticated;
grant all on public.admin_logs to service_role;
alter table public.admin_logs enable row level security;
create policy "log admin all" on public.admin_logs for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type public.discount_type not null,
  discount_value numeric(10,2) not null,
  expires_at timestamptz,
  usage_limit int,
  used_count int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.coupons to authenticated;
grant all on public.coupons to service_role;
alter table public.coupons enable row level security;
create policy "coupon read active" on public.coupons for select to authenticated using (is_active);
create policy "coupon admin all" on public.coupons for all to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users(id) on delete cascade,
  referee_id uuid not null references auth.users(id) on delete cascade,
  reward_status text not null default 'pending',
  created_at timestamptz not null default now(),
  unique (referrer_id, referee_id)
);
grant select, insert on public.referrals to authenticated;
grant all on public.referrals to service_role;
alter table public.referrals enable row level security;
create policy "ref self read" on public.referrals for select to authenticated
  using (auth.uid() in (referrer_id, referee_id) or public.is_admin(auth.uid()));
create policy "ref self insert" on public.referrals for insert to authenticated
  with check (auth.uid() = referrer_id);

-- =========================================================
-- Auto-create profile on signup + default client role
-- =========================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  chosen_role public.app_role := coalesce((new.raw_user_meta_data->>'role')::public.app_role, 'client');
  full_name_val text := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1));
begin
  insert into public.profiles(id, email, full_name)
    values (new.id, new.email, full_name_val)
    on conflict (id) do nothing;

  -- restrict self-service to client|worker; admin must be seeded manually
  if chosen_role not in ('client','worker') then chosen_role := 'client'; end if;
  insert into public.user_roles(user_id, role) values (new.id, chosen_role)
    on conflict do nothing;

  insert into public.wallets(user_id) values (new.id) on conflict do nothing;

  if chosen_role = 'client' then
    insert into public.clients(user_id) values (new.id) on conflict do nothing;
  else
    insert into public.workers(user_id) values (new.id) on conflict do nothing;
  end if;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- updated_at helper
create or replace function public.tg_touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create trigger touch_profiles before update on public.profiles for each row execute function public.tg_touch_updated_at();
create trigger touch_workers  before update on public.workers  for each row execute function public.tg_touch_updated_at();
create trigger touch_payments before update on public.payments for each row execute function public.tg_touch_updated_at();
create trigger touch_disputes before update on public.reports_disputes for each row execute function public.tg_touch_updated_at();

-- =========================================================
-- Radius search helper (Haversine, no PostGIS dependency)
-- =========================================================
create or replace function public.workers_within_radius(_lat double precision, _lng double precision, _km double precision)
returns setof public.workers
language sql stable as $$
  select * from public.workers
  where current_lat is not null and current_lng is not null
    and 6371 * acos(
      cos(radians(_lat)) * cos(radians(current_lat)) *
      cos(radians(current_lng) - radians(_lng)) +
      sin(radians(_lat)) * sin(radians(current_lat))
    ) <= _km
$$;

-- Realtime for messages, bookings, booking_status_history, notifications, call_requests
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.bookings;
alter publication supabase_realtime add table public.booking_status_history;
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.call_requests;
