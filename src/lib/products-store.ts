import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Product = {
  id: string;
  name: string;
  heading: string;
  subheading?: string;
  unit: string;
};

type Row = {
  id: string;
  name: string;
  heading: string;
  subheading: string | null;
  unit: string;
};

function rowToProduct(r: Row): Product {
  return {
    id: r.id,
    name: r.name,
    heading: r.heading || "Uncategorized",
    subheading: r.subheading ?? undefined,
    unit: r.unit,
  };
}

async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select("id,name,heading,subheading,unit")
    .order("heading", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw error;
  return (data as Row[]).map(rowToProduct);
}

export function useProducts(): Product[] {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["products"],
    queryFn: fetchProducts,
    staleTime: 10_000,
  });

  useEffect(() => {
    const channel = supabase
      .channel(`products-changes-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
        qc.invalidateQueries({ queryKey: ["products"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  return data ?? [];
}

export async function addProduct(p: {
  name: string;
  heading: string;
  subheading?: string;
  unit: string;
}): Promise<Product> {
  const { data, error } = await supabase
    .from("products")
    .insert({
      name: p.name,
      heading: p.heading || "Uncategorized",
      subheading: p.subheading ?? null,
      unit: p.unit || "cases",
    })
    .select("id,name,heading,subheading,unit")
    .single();
  if (error) throw error;
  return rowToProduct(data as Row);
}

export async function updateProduct(
  id: string,
  p: { name: string; heading: string; subheading?: string; unit: string },
) {
  const { error } = await supabase
    .from("products")
    .update({
      name: p.name,
      heading: p.heading || "Uncategorized",
      subheading: p.subheading ?? null,
      unit: p.unit || "cases",
    })
    .eq("id", id);
  if (error) throw error;
  // keep the denormalized name on past movements in sync
  const { error: mErr } = await supabase
    .from("movements")
    .update({ product: p.name, unit: p.unit || "cases" })
    .eq("product_id", id);
  if (mErr) throw mErr;
}

export async function deleteProduct(id: string) {
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw error;
}

export function headingsOf(products: Product[]): string[] {
  return Array.from(new Set(products.map((p) => p.heading))).sort((a, b) => a.localeCompare(b));
}

export function subheadingsOf(products: Product[], heading?: string): string[] {
  return Array.from(
    new Set(
      products
        .filter((p) => (heading ? p.heading === heading : true))
        .map((p) => p.subheading)
        .filter((s): s is string => Boolean(s)),
    ),
  ).sort((a, b) => a.localeCompare(b));
}
