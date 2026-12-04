import { useMemo, useState } from "react";
import {
  addMovement,
  computeInventory,
  deleteMovement,
  updateMovement,
  useMovements,
  type StockMovement,
} from "@/lib/inventory-store";
import { headingsOf, useProducts } from "@/lib/products-store";
import { useCustomers } from "@/lib/customers-store";

type Selection = { productId: string; name: string; unit: string; quantity: number };

export function MovementForm({ type }: { type: "in" | "out" }) {
  const products = useProducts();
  const movements = useMovements();
  const customers = useCustomers();
  const [selections, setSelections] = useState<Record<string, number>>({});
  const [partyId, setPartyId] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const headings = useMemo(() => headingsOf(products), [products]);
  const stockByProduct = new Map(
    computeInventory(movements, products).map((row) => [row.productId ?? row.product, row.stock]),
  );
  const selectedItems: Selection[] = products
    .filter((p) => (selections[p.id] ?? 0) > 0)
    .map((p) => ({
      productId: p.id,
      name: p.name,
      unit: p.unit,
      quantity: selections[p.id],
    }));
  const totalQuantity = selectedItems.reduce((sum, item) => sum + item.quantity, 0);

  function quantityOf(productId: string) {
    return selections[productId] ?? 0;
  }

  function setQuantity(productId: string, quantity: number) {
    const qty = Math.max(0, Math.floor(quantity));
    setSelections((prev) => ({ ...prev, [productId]: qty }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedItems.length === 0) return;
    if (type === "out" && !partyId) {
      setError("Select a customer");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const party = customers.find((c) => c.id === partyId)?.name ?? "";
      for (const item of selectedItems) {
        await addMovement({
          type,
          product: item.name,
          productId: item.productId,
          quantity: item.quantity,
          unit: item.unit,
          party: type === "in" ? note.trim() || "Supplier" : party,
          note: note.trim() || undefined,
        });
      }
      setSelections({});
      setPartyId("");
      setNote("");
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  const partyLabel = type === "in" ? "Supplier / note" : "Customer";

  return (
    <form
      onSubmit={submit}
      className="bg-card border border-border rounded-2xl p-4 space-y-4 shadow-sm"
    >
      <h2 className="font-semibold text-card-foreground">
        {type === "in" ? "Record incoming stock" : "Record outgoing stock"}
      </h2>

      {type === "out" && (
        <Field label="Customer">
          <select
            value={partyId}
            onChange={(e) => setPartyId(e.target.value)}
            className="input"
            required
          >
            <option value="">Select customer…</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
        </Field>
      )}

      <div className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground">Products</p>
        {headings.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No products yet — add them in the Items tab first.
          </p>
        )}
        {headings.map((heading) => (
          <div key={heading}>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-primary">
              {heading}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {products
                .filter((p) => (p.heading || "Uncategorized") === heading)
                .map((product) => {
                  const qty = quantityOf(product.id);
                  return (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-primary/10 bg-primary/5 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{product.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          Stock:{" "}
                          {stockByProduct.get(product.id) ?? stockByProduct.get(product.name) ?? 0}{" "}
                          {product.unit}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setQuantity(product.id, qty - 1)}
                          disabled={qty <= 0}
                          className="h-7 w-7 rounded-md border border-border text-sm disabled:opacity-40"
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-sm font-medium">{qty}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity(product.id, qty + 1)}
                          className="h-7 w-7 rounded-md border border-border text-sm"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-primary/15 bg-primary/5 p-3">
        <p className="mb-2 text-xs font-semibold text-muted-foreground">Order summary</p>
        {selectedItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">No products selected yet.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {selectedItems.map((item) => (
              <li key={item.productId} className="flex justify-between gap-2">
                <span className="truncate">
                  {item.name} · {item.quantity} {item.unit}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(item.productId, 0)}
                  className="text-xs text-destructive hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2 flex justify-between border-t border-primary/20 pt-2 text-sm font-semibold">
          <span>Total quantity</span>
          <span>{totalQuantity}</span>
        </div>
      </div>

      {type === "in" && (
        <Field label={partyLabel}>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Supplier name / invoice number"
            className="input"
          />
        </Field>
      )}

      {type === "out" && (
        <Field label="Note (optional)">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Invoice #, remarks..."
            className="input"
          />
        </Field>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}

      <button
        type="submit"
        disabled={busy || selectedItems.length === 0}
        className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition disabled:opacity-60"
      >
        {busy
          ? "Saving…"
          : saved
            ? "Saved ✓"
            : type === "in"
              ? "Add to stock"
              : "Remove from stock"}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-muted-foreground mb-1">{label}</span>
      {children}
    </label>
  );
}

export function MovementList({
  filter,
  onEmpty,
  items,
}: {
  filter?: (m: StockMovement) => boolean;
  onEmpty?: string;
  items?: StockMovement[];
}) {
  const movements = useMovements();
  const products = useProducts();
  const base = items ?? movements;
  const list = filter ? base.filter(filter) : base;
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (list.length === 0) {
    return (
      <div className="text-center text-sm text-muted-foreground py-10 border border-dashed border-border rounded-2xl">
        {onEmpty ?? "No records yet."}
      </div>
    );
  }

  async function onDelete(id: string) {
    if (!confirm("Delete this entry?")) return;
    setDeletingId(id);
    try {
      await deleteMovement(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <ul className="space-y-2">
      {list.map((m) => (
        <MovementRow
          key={m.id}
          m={m}
          products={products}
          deleting={deletingId === m.id}
          onDelete={() => onDelete(m.id)}
        />
      ))}
    </ul>
  );
}

function MovementRow({
  m,
  products,
  deleting,
  onDelete,
}: {
  m: StockMovement;
  products: ReturnType<typeof useProducts>;
  deleting: boolean;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [quantity, setQuantity] = useState(String(m.quantity));
  const [party, setParty] = useState(m.party);
  const [note, setNote] = useState(m.note ?? "");

  async function save() {
    const qty = Number(quantity);
    if (!qty || qty <= 0) return;
    await updateMovement(m.id, { quantity: qty, party, note: note || undefined });
    setEditing(false);
  }

  return (
    <li className="bg-card border border-border rounded-xl p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded ${
                m.type === "in"
                  ? "bg-primary/10 text-primary"
                  : "bg-destructive/10 text-destructive"
              }`}
            >
              {m.type === "in" ? "IN" : "OUT"}
            </span>
            <span className="font-medium text-sm truncate">{m.product}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {m.quantity} {m.unit} · {m.party || "—"}
          </p>
          {m.note && <p className="text-xs text-muted-foreground">{m.note}</p>}
          <p className="text-[11px] text-muted-foreground">
            {new Date(m.date).toLocaleString()} {m.user ? `· ${m.user}` : ""}
          </p>
        </div>
        <div className="flex gap-2 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="text-primary hover:underline"
          >
            Modify
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            className="text-destructive hover:underline disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      </div>

      {editing && (
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            type="number"
            className="input"
          />
          <input
            value={party}
            onChange={(e) => setParty(e.target.value)}
            className="input"
            placeholder="Party"
          />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="input"
            placeholder="Note"
          />
          <button
            type="button"
            onClick={() => void save()}
            className="sm:col-span-3 h-9 rounded-lg bg-primary text-sm font-medium text-primary-foreground"
          >
            Save changes
          </button>
        </div>
      )}
    </li>
  );
}
