import { useMemo, useState } from "react";
import { addMovement, deleteMovement, updateMovement, headingFor, useMovements, type StockMovement } from "@/lib/inventory-store";
import { addProduct, headingsOf, subheadingsOf, useProducts, type Product } from "@/lib/products-store";

export function MovementForm({ type }: { type: "in" | "out" }) {
  const movements = useMovements();
  const products = useProducts();
  const headings = headingsOf(products);

  const [heading, setHeading] = useState("");
  const [productId, setProductId] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newHeading, setNewHeading] = useState("");
  const [newSubheading, setNewSubheading] = useState("");
  const [newUnit, setNewUnit] = useState("cases");

  const [quantity, setQuantity] = useState("");
  const [party, setParty] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleProducts = heading ? products.filter((p) => p.heading === heading) : products;
  const selected = products.find((p) => p.id === productId);

  const knownParties = useMemo(
    () => Array.from(new Set(movements.filter((m) => m.type === type).map((m) => m.party))).sort(),
    [movements, type],
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const qty = Number(quantity);
    if (!qty || qty <= 0) return;
    setBusy(true);
    setError(null);
    try {
      let product = selected;
      if (creating) {
        if (!newName.trim()) {
          setError("Enter a product name");
          setBusy(false);
          return;
        }
        product = await addProduct({
          name: newName.trim(),
          heading: newHeading.trim() || "Uncategorized",
          subheading: newSubheading.trim() || undefined,
          unit: newUnit.trim() || "cases",
        });
      }
      if (!product) {
        setError("Select a product");
        setBusy(false);
        return;
      }

      await addMovement({
        type,
        product: product.name,
        productId: product.id,
        quantity: qty,
        unit: product.unit,
        party: party.trim(),
        note: note.trim() || undefined,
      });
      setQuantity("");
      setParty("");
      setNote("");
      setCreating(false);
      setNewName("");
      setNewHeading("");
      setNewSubheading("");
      setProductId(product.id);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  const partyLabel = type === "in" ? "Supplier" : "Customer";

  return (
    <form
      onSubmit={submit}
      className="bg-card border border-border rounded-2xl p-4 space-y-3 shadow-sm"
    >
      <h2 className="font-semibold text-card-foreground">
        {type === "in" ? "Record incoming stock" : "Record outgoing stock"}
      </h2>

      {!creating && (
        <>
          <Field label="Heading">
            <select
              value={heading}
              onChange={(e) => {
                setHeading(e.target.value);
                setProductId("");
              }}
              className="input"
            >
              <option value="">All headings</option>
              {headings.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Product">
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="input"
              required
            >
              <option value="">Select a product…</option>
              {visibleProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.subheading ? ` · ${p.subheading}` : ""}
                </option>
              ))}
            </select>
          </Field>

          <button
            type="button"
            onClick={() => setCreating(true)}
            className="text-xs font-medium text-primary hover:underline"
          >
            + New product
          </button>
        </>
      )}

      {creating && (
        <div className="rounded-xl border border-border p-3 space-y-3 bg-muted/30">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-muted-foreground">New product</p>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </div>
          <Field label="Product name">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Mango Juice 500ml"
              className="input"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Heading">
              <input
                value={newHeading}
                onChange={(e) => setNewHeading(e.target.value)}
                list="headings"
                placeholder="e.g. Juices"
                className="input"
              />
              <datalist id="headings">
                {headings.map((h) => (
                  <option key={h} value={h} />
                ))}
              </datalist>
            </Field>
            <Field label="Subheading">
              <input
                value={newSubheading}
                onChange={(e) => setNewSubheading(e.target.value)}
                list="subheadings"
                placeholder="e.g. 500ml"
                className="input"
              />
              <datalist id="subheadings">
                {subheadingsOf(products).map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </Field>
          </div>
          <Field label="Unit">
            <input
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              placeholder="cases / bottles"
              className="input"
            />
          </Field>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantity">
          <input
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            className="input"
            required
          />
        </Field>
        <Field label="Unit">
          <input
            value={creating ? newUnit : selected?.unit ?? ""}
            readOnly
            className="input bg-muted/50"
            placeholder="—"
          />
        </Field>
      </div>

      <Field label={`${partyLabel} (optional)`}>
        <input
          value={party}
          onChange={(e) => setParty(e.target.value)}
          list="parties"
          placeholder={type === "in" ? "Supplier name" : "Customer name"}
          className="input"
        />

        <datalist id="parties">
          {knownParties.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </Field>

      <Field label="Note (optional)">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Invoice #, remarks..."
          className="input"
        />
      </Field>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition disabled:opacity-60"
      >
        {busy ? "Saving…" : saved ? "Saved ✓" : type === "in" ? "Add to stock" : "Remove from stock"}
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
  products: Product[];
  deleting: boolean;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [productId, setProductId] = useState(m.productId ?? "");
  const [quantity, setQuantity] = useState(String(m.quantity));
  const [party, setParty] = useState(m.party ?? "");
  const [note, setNote] = useState(m.note ?? "");
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      setError("Enter a valid quantity");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const p = products.find((x) => x.id === productId);
      await updateMovement(m.id, {
        quantity: qty,
        party: party.trim(),
        note: note.trim(),
        ...(p ? { productId: p.id, product: p.name, unit: p.unit } : {}),
      });
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <li className="bg-card border border-border rounded-xl p-3 space-y-3">
        <Field label="Product">
          <select value={productId} onChange={(e) => setProductId(e.target.value)} className="input">
            <option value="">{m.product} (unchanged)</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.heading}
                {p.subheading ? ` · ${p.subheading}` : ""}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantity">
            <input
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              type="number"
              min="0"
              inputMode="numeric"
              className="input"
            />
          </Field>
          <Field label={m.type === "in" ? "Supplier (optional)" : "Customer (optional)"}>
            <input value={party} onChange={(e) => setParty(e.target.value)} className="input" />
          </Field>
        </div>
        <Field label="Note (optional)">
          <input value={note} onChange={(e) => setNote(e.target.value)} className="input" />
        </Field>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div className="flex gap-2">
          <button
            onClick={save}
            disabled={saving}
            className="flex-1 h-9 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <button
            onClick={() => setEditing(false)}
            className="flex-1 h-9 rounded-lg border border-border text-sm"
          >
            Cancel
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="bg-card border border-border rounded-xl p-3 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] uppercase tracking-wide font-semibold px-1.5 py-0.5 rounded ${
              m.type === "in" ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"
            }`}
          >
            {m.type === "in" ? "IN" : "OUT"}
          </span>
          <p className="font-medium text-sm text-card-foreground truncate">{m.product}</p>
        </div>
        <p className="text-[11px] text-muted-foreground mt-0.5">{headingFor(m, products)}</p>
        <p className="text-xs text-muted-foreground mt-1 truncate">
          {m.party ? `${m.party} · ` : ""}
          {new Date(m.date).toLocaleDateString()}
          {m.user ? ` · by ${m.user}` : ""}
          {m.note ? ` · ${m.note}` : ""}
        </p>
      </div>
      <div className="text-right shrink-0 flex flex-col items-end gap-1">
        <p className="font-semibold text-sm text-card-foreground">
          {m.type === "in" ? "+" : "−"}
          {m.quantity}
        </p>
        <p className="text-[11px] text-muted-foreground">{m.unit}</p>
        <div className="flex gap-2">
          <button
            onClick={() => setEditing(true)}
            className="text-[10px] text-muted-foreground hover:text-primary"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            disabled={deleting}
            className="text-[10px] text-muted-foreground hover:text-destructive"
          >
            {deleting ? "…" : "Delete"}
          </button>
        </div>
      </div>
    </li>
  );
}

