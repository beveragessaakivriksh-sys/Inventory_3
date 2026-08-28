DROP INDEX IF EXISTS public.products_name_key;
CREATE UNIQUE INDEX products_name_heading_sub_key ON public.products (lower(name), lower(heading), lower(coalesce(subheading, '')));