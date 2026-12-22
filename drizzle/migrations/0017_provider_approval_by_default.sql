ALTER TABLE public.workers ALTER COLUMN requires_approval SET DEFAULT true;
UPDATE public.workers SET requires_approval = true WHERE requires_approval = false;