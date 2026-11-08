ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
ALTER TABLE public.skills ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
DROP POLICY IF EXISTS "cat named read" ON public.categories;
CREATE POLICY "cat active read" ON public.categories FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "skill named read" ON public.skills;
CREATE POLICY "skill active read" ON public.skills FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin(auth.uid()));