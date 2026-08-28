
CREATE TABLE public.movements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('in','out')),
  product TEXT NOT NULL,
  quantity NUMERIC NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL DEFAULT 'cases',
  party TEXT NOT NULL,
  note TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.movements TO authenticated;
GRANT ALL ON public.movements TO service_role;

ALTER TABLE public.movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view all movements"
  ON public.movements FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert movements"
  ON public.movements FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated users can update any movement"
  ON public.movements FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete any movement"
  ON public.movements FOR DELETE
  TO authenticated
  USING (true);

CREATE INDEX movements_created_at_idx ON public.movements (created_at DESC);

ALTER PUBLICATION supabase_realtime ADD TABLE public.movements;
