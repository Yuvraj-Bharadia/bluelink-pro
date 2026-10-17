CREATE OR REPLACE FUNCTION public.guard_booking_request() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF auth.uid() IS DISTINCT FROM NEW.client_id OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role='client' AND is_primary) THEN RAISE EXCEPTION 'Use your client account to request services'; END IF;
  IF NEW.client_id=NEW.worker_id THEN RAISE EXCEPTION 'Cannot request your own service'; END IF;
  IF NEW.ends_at<=NEW.starts_at OR NEW.starts_at<=now() OR NEW.status<>'pending' OR NEW.booking_id IS NOT NULL THEN RAISE EXCEPTION 'Invalid service request'; END IF;
 ELSE
  IF NEW.worker_id<>OLD.worker_id OR NEW.client_id<>OLD.client_id OR NEW.starts_at<>OLD.starts_at OR NEW.ends_at<>OLD.ends_at OR NEW.category_id IS DISTINCT FROM OLD.category_id THEN RAISE EXCEPTION 'Request details cannot be changed'; END IF;
  IF NEW.booking_id IS DISTINCT FROM OLD.booking_id THEN RAISE EXCEPTION 'Booking links are managed automatically'; END IF;
  IF NEW.status<>OLD.status THEN
   IF OLD.status<>'pending' THEN RAISE EXCEPTION 'This request has already been answered'; END IF;
   IF NEW.status IN ('accepted','declined') AND auth.uid() IS DISTINCT FROM OLD.worker_id THEN RAISE EXCEPTION 'Only the service provider can answer requests'; END IF;
   IF NEW.status='cancelled' AND auth.uid() IS DISTINCT FROM OLD.client_id THEN RAISE EXCEPTION 'Only the client can cancel a request'; END IF;
   IF NEW.status NOT IN ('accepted','declined','cancelled') THEN RAISE EXCEPTION 'Invalid request transition'; END IF;
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER aa_guard_booking_request BEFORE INSERT OR UPDATE ON public.booking_requests FOR EACH ROW EXECUTE FUNCTION public.guard_booking_request();
CREATE OR REPLACE FUNCTION public.tg_request_slot_free() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.status IN ('pending','accepted') AND EXISTS(SELECT 1 FROM public.calendar_entries ce WHERE ce.worker_id=NEW.worker_id AND ce.booking_id IS DISTINCT FROM NEW.booking_id AND tstzrange(ce.starts_at,ce.ends_at,'[)') && tstzrange(NEW.starts_at,NEW.ends_at,'[)')) THEN RAISE EXCEPTION 'That time slot is no longer available'; END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.tg_request_accept() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE new_booking uuid; rate numeric;
BEGIN
 IF NEW.status='accepted' AND OLD.status='pending' THEN
  IF auth.uid() IS DISTINCT FROM NEW.worker_id THEN RAISE EXCEPTION 'Only the service provider can accept'; END IF;
  SELECT hourly_rate INTO rate FROM public.workers WHERE user_id=NEW.worker_id;
  INSERT INTO public.bookings(client_id,worker_id,category_id,status,scheduled_start,scheduled_end,notes,price_estimate) VALUES(NEW.client_id,NEW.worker_id,NEW.category_id,'accepted',NEW.starts_at,NEW.ends_at,NEW.message,rate*extract(epoch FROM (NEW.ends_at-NEW.starts_at))/3600) RETURNING id INTO new_booking;
  NEW.booking_id:=new_booking;
 END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.sync_booking_calendar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.status IN ('accepted','worker_on_the_way','arrived','in_progress','completed') THEN
  IF NOT EXISTS(SELECT 1 FROM public.calendar_entries WHERE booking_id=NEW.id) THEN
   INSERT INTO public.calendar_entries(worker_id,kind,title,service_label,customer_name,booking_id,starts_at,ends_at,source) SELECT NEW.worker_id,'booking',coalesce(c.name,'Service booking'),c.name,p.full_name,NEW.id,NEW.scheduled_start,NEW.scheduled_end,'platform' FROM public.profiles p LEFT JOIN public.categories c ON c.id=NEW.category_id WHERE p.id=NEW.client_id;
  END IF;
 ELSIF NEW.status IN ('cancelled','rejected','refunded') THEN
  DELETE FROM public.calendar_entries WHERE booking_id=NEW.id;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER bookings_calendar_sync AFTER INSERT OR UPDATE OF status ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.sync_booking_calendar();
CREATE OR REPLACE FUNCTION public.guard_booking_participants() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.client_id<>OLD.client_id OR NEW.worker_id<>OLD.worker_id OR NEW.scheduled_start<>OLD.scheduled_start OR NEW.scheduled_end<>OLD.scheduled_end THEN RAISE EXCEPTION 'Booking participants and schedule cannot be changed'; END IF;
 IF NEW.status<>OLD.status AND NOT public.is_admin(auth.uid()) THEN
  IF NEW.status IN ('accepted','rejected','worker_on_the_way','arrived','in_progress','completed') AND auth.uid() IS DISTINCT FROM OLD.worker_id THEN RAISE EXCEPTION 'Only the service provider can update job progress'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER aa_guard_booking_participants BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.guard_booking_participants();