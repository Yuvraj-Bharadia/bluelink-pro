CREATE TABLE public.api_rate_limits (
  key text NOT NULL,
  window_start timestamptz NOT NULL,
  hits integer NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);
ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.api_rate_limits FROM anon, authenticated;
GRANT ALL ON public.api_rate_limits TO service_role;

-- Counts one call for a key in the current window and says whether it is still within the limit.
CREATE OR REPLACE FUNCTION public.api_rate_hit(_key text, _limit integer, _window_seconds integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE win timestamptz := to_timestamp(floor(extract(epoch FROM now()) / _window_seconds) * _window_seconds); n integer;
BEGIN
  DELETE FROM public.api_rate_limits WHERE window_start < now() - interval '2 days';
  INSERT INTO public.api_rate_limits AS r (key, window_start, hits) VALUES (_key, win, 1)
  ON CONFLICT (key, window_start) DO UPDATE SET hits = r.hits + 1
  RETURNING hits INTO n;
  RETURN n <= _limit;
END $$;
REVOKE ALL ON FUNCTION public.api_rate_hit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.api_rate_hit(text, integer, integer) TO service_role;