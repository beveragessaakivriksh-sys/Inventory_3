import { createFileRoute } from "@tanstack/react-router";
import { Gate } from "@/components/Gate";
import { AppLayout } from "@/components/AppLayout";
import { useState } from "react";
import { useCustomers, addCustomer, updateCustomer, deleteCustomer } from "@/lib/customers-store";

export const Route = createFileRoute("/customers")({
  head: () => ({
    meta: [
      { title: "Customers · Saaki Vriksh Beverages" },
      { name: "description", content: "Manage customer names for outgoing stock." },
    ],
  }),
  component: () => (
    <Gate>
      <AppLayout>
        <CustomersPage />
      </AppLayout>
    </Gate>
  ),
});

function CustomersPage() {
  const customers = useCustomers();
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = name.trim();
    if (!value) return;
    setBusy(true);
    setError(null);
    try {
      await addCustomer(value);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add customer");
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(id: string) {
    const value = editingName.trim();
    if (!value) return;
    setBusy(true);
    setError(null);
    try {
      await updateCustomer(id, value);
      setEditingId(null);
      setEditingName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update customer");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string, customerName: string) {
    if (!confirm(`Delete customer "${customerName}"?`)) return;
    setBusy(true);
    setError(null);
    try {
      await deleteCustomer(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete customer");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-card border border-border rounded-2xl p-4 space-y-3 shadow-sm">
        <h2 className="font-semibold text-card-foreground">Add customer</h2>
        <form onSubmit={submit} className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Customer name"
            className="input flex-1"
            required
          />
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="h-11 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            Add
          </button>
        </form>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      <div>
        <h2 className="font-semibold mb-2">Customers</h2>
        {customers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            No customers yet. Add one above.
          </div>
        ) : (
          <ul className="space-y-2">
            {customers.map((customer) => (
              <li
                key={customer.id}
                className="bg-card border border-border rounded-xl px-3 py-2 flex items-center justify-between gap-2"
              >
                {editingId === customer.id ? (
                  <div className="flex flex-1 gap-2">
                    <input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="input flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => void saveEdit(customer.id)}
                      disabled={busy}
                      className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-60"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditingName("");
                      }}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="text-sm font-medium">{customer.name}</span>
                    <div className="flex gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(customer.id);
                          setEditingName(customer.name);
                        }}
                        className="text-primary hover:underline"
                      >
                        Modify
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(customer.id, customer.name)}
                        className="text-destructive hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
