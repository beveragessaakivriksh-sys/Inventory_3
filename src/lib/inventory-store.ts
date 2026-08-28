import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Product } from "@/lib/products-store";
import { getSelectedWarehouseId, useSelectedWarehouseId } from "@/lib/warehouse-store";

export type StockMovement = {
  id: string;
  type: "in" | "out";
  product: string;
  productId?: string;
  quantity: number;
  unit: string;
  party: string;
  note?: string;
  warehouseId?: string;
  date: string; // ISO (mapped from created_at)
  user?: string; // email of who recorded
};

type Row = {
  id: string;
  type: "in" | "out";
  product: string;
  product_id: string | null;
  quantity: number;
  unit: string;
  party: string;
  note: string | null;
  user_email: string | null;
  warehouse_id: string | null;
  created_at: string;
};

function rowToMovement(r: Row): StockMovement {
  return {
    id: r.id,
    type: r.type,
    product: r.product,
    productId: r.product_id ?? undefined,
    quantity: Number(r.quantity),
    unit: r.unit,
    party: r.party,
    note: r.note ?? undefined,
    warehouseId: r.warehouse_id ?? undefined,
    date: r.created_at,
    user: r.user_email ?? undefined,
  };
}

async function fetchMovements(): Promise<StockMovement[]> {
  const { data, error } = await supabase
    .from("movements")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as Row[]).map(rowToMovement);
}

export function useMovements(): StockMovement[] {
  const qc = useQueryClient();
  const warehouseId = useSelectedWarehouseId();
  const { data } = useQuery({
    queryKey: ["movements"],
    queryFn: fetchMovements,
    staleTime: 10_000,
  });

  useEffect(() => {
    const channel = supabase
      .channel(`movements-changes-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "movements" },
        () => {
          qc.invalidateQueries({ queryKey: ["movements"] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  const all = data ?? [];
  return warehouseId ? all.filter((m) => m.warehouseId === warehouseId) : all;
}

export async function addMovement(m: {
  type: "in" | "out";
  product: string;
  productId?: string;
  quantity: number;
  unit: string;
  party: string;
  note?: string;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) throw new Error("Not signed in");

  const { error } = await supabase.from("movements").insert({
    type: m.type,
    product: m.product,
    product_id: m.productId ?? null,
    quantity: m.quantity,
    unit: m.unit,
    party: m.party,
    note: m.note ?? null,
    user_id: user.id,
    user_email: user.email ?? null,
    warehouse_id: getSelectedWarehouseId(),
  });
  if (error) throw error;
}

export async function updateMovement(
  id: string,
  patch: {
    productId?: string;
    product?: string;
    unit?: string;
    quantity?: number;
    party?: string;
    note?: string;
  },
) {
  const { error } = await supabase
    .from("movements")
    .update({
      ...(patch.product !== undefined ? { product: patch.product } : {}),
      ...(patch.productId !== undefined ? { product_id: patch.productId } : {}),
      ...(patch.unit !== undefined ? { unit: patch.unit } : {}),
      ...(patch.quantity !== undefined ? { quantity: patch.quantity } : {}),
      ...(patch.party !== undefined ? { party: patch.party } : {}),
      ...(patch.note !== undefined ? { note: patch.note || null } : {}),
    })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteMovement(id: string) {
  const { error } = await supabase.from("movements").delete().eq("id", id);
  if (error) throw error;
}

export type InventoryRow = {
  product: string;
  productId?: string;
  unit: string;
  heading: string;
  subheading?: string;
  inQty: number;
  outQty: number;
  stock: number;
};

/** Resolve the catalog product for a movement (by id, falling back to name). */
export function productFor(m: StockMovement, products: Product[]): Product | undefined {
  if (m.productId) {
    const byId = products.find((p) => p.id === m.productId);
    if (byId) return byId;
  }
  // Names can repeat across headings/subheadings, so only fall back to a name
  // match when it is unambiguous.
  const matches = products.filter((p) => p.name.toLowerCase() === m.product.toLowerCase());
  return matches.length === 1 ? matches[0] : undefined;
}

export function headingFor(m: StockMovement, products: Product[]): string {
  return productFor(m, products)?.heading ?? "Uncategorized";
}

export function computeInventory(list: StockMovement[], products: Product[] = []): InventoryRow[] {
  const map = new Map<string, InventoryRow>();
  // Seed every catalog product so items with zero stock still show up.
  for (const p of products) {
    map.set(p.id, {
      product: p.name,
      productId: p.id,
      unit: p.unit,
      heading: p.heading,
      subheading: p.subheading,
      inQty: 0,
      outQty: 0,
      stock: 0,
    });
  }
  for (const m of list) {
    const p = productFor(m, products);
    const key = p ? p.id : `${m.product.toLowerCase()}||${m.unit}`;
    const row =
      map.get(key) ??
      ({
        product: p?.name ?? m.product,
        productId: p?.id,
        unit: p?.unit ?? m.unit,
        heading: p?.heading ?? "Uncategorized",
        subheading: p?.subheading,
        inQty: 0,
        outQty: 0,
        stock: 0,
      } satisfies InventoryRow);
    if (m.type === "in") row.inQty += m.quantity;
    else row.outQty += m.quantity;
    row.stock = row.inQty - row.outQty;
    map.set(key, row);
  }
  return Array.from(map.values()).sort(
    (a, b) => a.heading.localeCompare(b.heading) || a.product.localeCompare(b.product),
  );
}
