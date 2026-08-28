CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  heading text NOT NULL DEFAULT 'Uncategorized',
  subheading text,
  unit text NOT NULL DEFAULT 'cases',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX products_name_key ON public.products (lower(name));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view products" ON public.products FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert products" ON public.products FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update products" ON public.products FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can delete products" ON public.products FOR DELETE TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$
LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.products (name, unit)
SELECT DISTINCT ON (lower(m.product)) m.product, m.unit
FROM public.movements m
ORDER BY lower(m.product), m.created_at ASC;

ALTER TABLE public.movements ADD COLUMN product_id uuid REFERENCES public.products(id) ON DELETE SET NULL;

UPDATE public.movements m SET product_id = p.id
FROM public.products p WHERE lower(p.name) = lower(m.product);

CREATE INDEX movements_product_id_idx ON public.movements (product_id);