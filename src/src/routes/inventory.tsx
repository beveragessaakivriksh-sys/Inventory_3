import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Gate } from "@/components/Gate";
import { AppLayout } from "@/components/AppLayout";
import { computeInventory, useMovements } from "@/lib/inventory-store";
import { headingsOf, subheadingsOf, useProducts } from "@/lib/products-store";
import { exportStockPdf } from "@/lib/stock-pdf";
import { useSelectedWarehouseId, useWarehouses } from "@/lib/warehouse-store";

export const Route = createFileRoute("/inventory")({
  head: () => ({
    meta: [
      { title: "Inventory · Saaki Vriksh Beverages" },
      { name: "description", content: "Current inventory on hand, grouped by heading." },
    ],
  }),
  component: () => (
    <Gate>
      <AppLayout>
        <InventoryView />
      </AppLayout>
    </Gate>
  ),
});

function InventoryView() {
  const movements = useMovements();
  const products = useProducts();
  const warehouses = useWarehouses();
  const warehouseId = useSelectedWarehouseId();
  const [heading, setHeading] = useState("");
  const [subheading, setSubheading] = useState("");
  const [q, setQ] = useState("");

  const headings = headingsOf(products);
  const subheadings = subheadingsOf(products, heading || undefined);
  const rows = computeInventory(movements, products)
    .filter((r) => (heading ? r.heading === heading : true))
    .filter((r) => (subheading ? r.subheading === subheading : true))
    .filter((r) => (q.trim() ? r.product.toLowerCase().includes(q.trim().toLowerCase()) : true));

  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const list = groups.get(r.heading) ?? [];
    list.push(r);
    groups.set(r.heading, list);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Current stock</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{rows.length} products</span>
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() =>
              exportStockPdf({
                rows,
                heading: heading || undefined,
                subheading: subheading || undefined,
                warehouse: warehouses.find((w) => w.id === warehouseId)?.name,
              })
            }
            className="text-xs font-medium rounded-lg border border-border px-2.5 py-1.5 hover:bg-muted disabled:opacity-50"
          >
            Save PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <select
          value={heading}
          onChange={(e) => {
            setHeading(e.target.value);
            setSubheading("");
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
        <select
          value={subheading}
          onChange={(e) => setSubheading(e.target.value)}
          disabled={!heading}
          className="input disabled:opacity-50"
        >
          <option value="">All subheadings</option>
          {subheadings.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search product…"
        className="input w-full"
      />

      {rows.length === 0 ? (
        <div className="text-center text-sm text-muted-foreground py-10 border border-dashed border-border rounded-2xl">
          No products in stock.
        </div>
      ) : (
        <div className="space-y-4">
          {Array.from(groups.entries()).map(([h, list]) => (
            <section key={h} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {h} · {list.reduce((s, r) => s + r.stock, 0)} total
              </h3>
              <ul className="space-y-2">
                {list.map((r) => (
                  <li
                    key={r.productId ?? r.product + r.unit}
                    className="bg-card border border-border rounded-xl p-3 shadow-sm flex items-center justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-card-foreground truncate">
                        {r.product}
                      </p>
                      {r.subheading && (
                        <p className="text-[11px] text-muted-foreground">{r.subheading}</p>
                      )}
                    </div>
                    <p className="font-semibold text-sm text-primary tabular-nums shrink-0">
                      {r.stock} {r.unit}
                    </p>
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
