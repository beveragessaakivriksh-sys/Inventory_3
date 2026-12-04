import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Customer = {
  id: string;
  name: string;
};

type Row = { id: string; name: string };

async function fetchCustomers(): Promise<Customer[]> {
  const { data, error } = await supabase
    .from("customers")
    .select("id,name")
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Row[];
}

export function useCustomers(): Customer[] {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["customers"],
    queryFn: fetchCustomers,
    staleTime: 10_000,
  });

  useEffect(() => {
    const channel = supabase
      .channel(`customers-changes-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "customers" }, () => {
        qc.invalidateQueries({ queryKey: ["customers"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  return data ?? [];
}

export async function addCustomer(name: string): Promise<Customer> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Enter a customer name");
  const { data, error } = await supabase
    .from("customers")
    .insert({ name: trimmed })
    .select("id,name")
    .single();
  if (error) throw error;
  return data as Row;
}

export async function updateCustomer(id: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Enter a customer name");
  const { error } = await supabase.from("customers").update({ name: trimmed }).eq("id", id);
  if (error) throw error;
}

export async function deleteCustomer(id: string) {
  const { error } = await supabase.from("customers").delete().eq("id", id);
  if (error) throw error;
}
