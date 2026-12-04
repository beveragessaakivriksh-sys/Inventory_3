import { useEffect, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Warehouse = { id: string; name: string };

const KEY = "svb.selectedWarehouse";
let selected: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function setSelectedWarehouse(id: string | null) {
  selected = id;
  if (typeof window !== "undefined") {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  }
  emit();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Currently selected warehouse id (null = all locations). */
export function useSelectedWarehouseId(): string | null {
  const value = useSyncExternalStore(
    subscribe,
    () => selected,
    () => null,
  );
  useEffect(() => {
    if (selected === null) {
      const stored = localStorage.getItem(KEY);
      if (stored) setSelectedWarehouse(stored);
    }
  }, []);
  return value;
}

async function fetchWarehouses(): Promise<Warehouse[]> {
  const { data, error } = await supabase
    .from("warehouses")
    .select("id,name")
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Warehouse[];
}

export function useWarehouses(): Warehouse[] {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["warehouses"],
    queryFn: fetchWarehouses,
    staleTime: 10_000,
  });

  useEffect(() => {
    const channel = supabase
      .channel(`warehouses-changes-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "warehouses" }, () => {
        qc.invalidateQueries({ queryKey: ["warehouses"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  return data ?? [];
}

export function getSelectedWarehouseId(): string | null {
  return selected;
}

export async function addWarehouse(name: string) {
  const { error } = await supabase.from("warehouses").insert({ name: name.trim() });
  if (error) throw error;
}

export async function updateWarehouse(id: string, name: string) {
  const { error } = await supabase
    .from("warehouses")
    .update({ name: name.trim() })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteWarehouse(id: string) {
  const { error } = await supabase.from("warehouses").delete().eq("id", id);
  if (error) throw error;
  if (selected === id) setSelectedWarehouse(null);
}
