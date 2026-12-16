BEGIN;
CREATE TABLE IF NOT EXISTS public.wedding_slideshow (
 id integer PRIMARY KEY CHECK (id = 1),
 config jsonb NOT NULL DEFAULT '{}'::jsonb
);
ALTER TABLE public.wedding_slideshow ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wedding_slideshow FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.wedding_slideshow TO service_role;
INSERT INTO public.wedding_slideshow(id) VALUES (1) ON CONFLICT DO NOTHING;
COMMIT;
