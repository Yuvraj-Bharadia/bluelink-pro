CREATE OR REPLACE FUNCTION public.enforce_booking_transition() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE allowed boolean:=false; actor uuid:=auth.uid();
BEGIN
 IF TG_OP='INSERT' THEN RETURN NEW; END IF;
 IF NEW.status=OLD.status THEN RETURN NEW; END IF;
 allowed:=CASE OLD.status WHEN 'pending' THEN NEW.status IN ('accepted','rejected','cancelled') WHEN 'accepted' THEN NEW.status IN ('worker_on_the_way','cancelled') WHEN 'worker_on_the_way' THEN NEW.status IN ('arrived','cancelled') WHEN 'arrived' THEN NEW.status IN ('in_progress','cancelled') WHEN 'in_progress' THEN NEW.status IN ('completed','cancelled') WHEN 'completed' THEN NEW.status='refunded' AND public.is_admin(actor) ELSE false END;
 IF NOT allowed THEN RAISE EXCEPTION 'Illegal booking transition: % -> %',OLD.status,NEW.status; END IF;
 INSERT INTO public.booking_status_history(booking_id,status,changed_by) VALUES(NEW.id,NEW.status,actor);
 NEW.updated_at:=now(); RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.record_initial_booking_history() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.booking_status_history(booking_id,status,changed_by) VALUES(NEW.id,NEW.status,auth.uid()); RETURN NEW; END $$;
CREATE TRIGGER booking_initial_history AFTER INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.record_initial_booking_history();