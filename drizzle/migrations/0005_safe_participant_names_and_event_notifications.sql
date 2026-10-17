CREATE VIEW public.display_profiles WITH (security_barrier=true) AS SELECT id,full_name,avatar_url FROM public.profiles;
GRANT SELECT ON public.display_profiles TO anon,authenticated;
GRANT ALL ON public.display_profiles TO service_role;
COMMENT ON VIEW public.display_profiles IS 'Public display names and avatars only; excludes email, phone and all private profile fields.';
CREATE OR REPLACE FUNCTION public.notify_request_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' THEN
 INSERT INTO public.notifications(user_id,type,title,body,related_entity_type,related_entity_id) VALUES(NEW.worker_id,'booking_request','New service request',coalesce(NEW.service_label,'Service')||' requested','booking_request',NEW.id);
 ELSIF NEW.status<>OLD.status AND NEW.status IN ('accepted','declined','cancelled') THEN
 INSERT INTO public.notifications(user_id,type,title,related_entity_type,related_entity_id) VALUES(CASE WHEN NEW.status='cancelled' THEN NEW.worker_id ELSE NEW.client_id END,'request_'||NEW.status::text,'Request '||NEW.status::text,'booking_request',NEW.id);
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER request_event_notifications AFTER INSERT OR UPDATE OF status ON public.booking_requests FOR EACH ROW EXECUTE FUNCTION public.notify_request_event();
CREATE OR REPLACE FUNCTION public.notify_booking_progress() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.status<>OLD.status THEN INSERT INTO public.notifications(user_id,type,title,related_entity_type,related_entity_id) VALUES(CASE WHEN NEW.status='cancelled' AND auth.uid()=NEW.client_id THEN NEW.worker_id ELSE NEW.client_id END,'booking_'||NEW.status::text,'Booking '||replace(NEW.status::text,'_',' '),'booking',NEW.id); END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER booking_progress_notifications AFTER UPDATE OF status ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.notify_booking_progress();