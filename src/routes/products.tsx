import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Gate } from "@/components/Gate";
import { AppLayout } from "@/components/AppLayout";
import {
  addProduct,
  deleteProduct,
  headingsOf,
  subheadingsOf,
  updateProduct,
  useProducts,
  type Product,
} from "@/lib/products-store";
import { Pencil, Trash2 } from "lucide-react";

export const Route = createFileRoute("/products")({
  head: () => ({
    meta: [
      { title: "Products · Saaki Vriksh Beverages" },
      { name: "description", content: "Manage products, headings and subheadings." },
    ],
  }),
  component: () => (
    <Gate>
      <AppLayout>
        <ProductsView />
      </AppLayout>
    </Gate>
  ),
});

type Draft = { name: string; heading: string; subheading: string; unit: string };

const emptyDraft: Draft = { name: "", heading: "", subheading: "", unit: "cases" };

function ProductsView() {
  const products = useProducts();
  const headings = headingsOf(products);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const visible = products.filter((p) => (filter ? p.heading === filter : true));
  const groups = new Map<string, Product[]>();
  for (const p of visible) {
    const list = groups.get(p.heading) ?? [];
    list.push(p);
    groups.set(p.heading, list);
  }

  function startEdit(p: Product) {
    setAdding(false);
    setEditingId(p.id);
    setDraft({
      name: p.name,
      heading: p.heading,
      subheading: p.subheading ?? "",
      unit: p.unit,
    });
    setError(null);
  }

  async function save() {
    if (!draft.name.trim()) {
      setError("Product name is required");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        name: draft.name.trim(),
        heading: draft.heading.trim() || "Uncategorized",
        subheading: draft.subheading.trim() || undefined,
        unit: draft.unit.trim() || "cases",
      };
      if (editingId) await updateProduct(editingId, payload);
      else await addProduct(payload);
      setEditingId(null);
      setAdding(false);
      setDraft(emptyDraft);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  async function remove(p: Product) {
    if (!confirm(`Delete "${p.name}"? Past transactions are kept.`)) return;
    await deleteProduct(p.id);
  }

  const editorOpen = adding || editingId !== null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Products</h2>
        <span className="text-xs text-muted-foreground">{products.length} total</span>
      </div>

      <div className="flex gap-2">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input flex-1">
          <option value="">All headings</option>
          {headings.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setDraft(emptyDraft);
            setAdding(true);
          }}
          className="h-11 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition"
        >
          Add
        </button>
      </div>

      {editorOpen && (
        <div className="bg-card border border-border rounded-2xl p-4 space-y-3 shadow-sm">
          <p className="text-sm font-semibold">{editingId ? "Edit product" : "New product"}</p>
          <label className="block">
            <span className="block text-xs font-medium text-muted-foreground mb-1">Name</span>
            <input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="input"
              placeholder="e.g. Mango Juice 500ml"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-muted-foreground mb-1">Heading</span>
              <input
                value={draft.heading}
                onChange={(e) => setDraft({ ...draft, heading: e.target.value })}
                list="all-headings"
                className="input"
                placeholder="e.g. Juices"
              />
              <datalist id="all-headings">
                {headings.map((h) => (
                  <option key={h} value={h} />
                ))}
              </datalist>
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-muted-foreground mb-1">
                Subheading
              </span>
              <input
                value={draft.subheading}
                onChange={(e) => setDraft({ ...draft, subheading: e.target.value })}
                list="all-subheadings"
                className="input"
                placeholder="e.g. 500ml"
              />
              <datalist id="all-subheadings">
                {subheadingsOf(products).map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </label>
          </div>
          <label className="block">
            <span className="block text-xs font-medium text-muted-foreground mb-1">Unit</span>
            <input
              value={draft.unit}
              onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
              className="input"
              placeholder="cases / bottles"
            />
          </label>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={busy}
              className="flex-1 h-11 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setEditingId(null);
                setError(null);
              }}
              className="h-11 px-4 rounded-lg border border-border text-sm font-medium hover:bg-accent transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {products.length === 0 ? (
        <div className="text-center text-sm text-muted-foreground py-10 border border-dashed border-border rounded-2xl">
          No products yet. Add your first one.
        </div>
      ) : (
        <div className="space-y-4">
          {Array.from(groups.entries()).map(([h, list]) => (
            <section key={h} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {h}
              </h3>
              <ul className="space-y-2">
                {list.map((p) => (
                  <li
                    key={p.id}
                    className="bg-card border border-border rounded-xl p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-card-foreground truncate">{p.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {p.subheading ? `${p.subheading} · ` : ""}
                        {p.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => startEdit(p)}
                        aria-label={`Edit ${p.name}`}
                        className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => void remove(p)}
                        aria-label={`Delete ${p.name}`}
                        className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
