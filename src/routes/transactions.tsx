import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Gate } from "@/components/Gate";
import { AppLayout } from "@/components/AppLayout";
import { MovementList } from "@/components/MovementForm";
import { productFor, useMovements, type StockMovement } from "@/lib/inventory-store";
import { headingsOf, subheadingsOf, useProducts } from "@/lib/products-store";
import { exportHistoryPdf } from "@/lib/history-pdf";
import { FileDown } from "lucide-react";

export const Route = createFileRoute("/transactions")({
  head: () => ({
    meta: [
      { title: "Transactions · Saaki Vriksh Beverages" },
      { name: "description", content: "All stock transactions with heading and date filters." },
    ],
  }),
  component: () => (
    <Gate>
      <AppLayout>
        <TransactionsView />
      </AppLayout>
    </Gate>
  ),
});

type Filter = "all" | "in" | "out";

function TransactionsView() {
  const movements = useMovements();
  const products = useProducts();
  const [filter, setFilter] = useState<Filter>("all");
  const [heading, setHeading] = useState("");
  const [subheading, setSubheading] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const headings = headingsOf(products);
  const subheadings = subheadingsOf(products, heading || undefined);

  function matches(m: StockMovement) {
    if (filter !== "all" && m.type !== filter) return false;
    const p = productFor(m, products);
    if (heading && (p?.heading ?? "Uncategorized") !== heading) return false;
    if (subheading && (p?.subheading ?? "") !== subheading) return false;
    const t = new Date(m.date).getTime();
    if (from && t < new Date(`${from}T00:00:00`).getTime()) return false;
    if (to && t > new Date(`${to}T23:59:59`).getTime()) return false;
    return true;
  }

  const list = movements.filter(matches);

  return (
    <div className="space-y-4">
      <h2 className="font-semibold">All transactions</h2>

      <div className="inline-flex bg-muted rounded-lg p-1 text-xs font-medium">
        {(["all", "in", "out"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-md transition ${
              filter === f
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {f === "all" ? "All" : f === "in" ? "Incoming" : "Outgoing"}
          </button>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl p-3 space-y-3 shadow-sm">
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="block text-xs font-medium text-muted-foreground mb-1">Heading</span>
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
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-muted-foreground mb-1">Subheading</span>
            <select
              value={subheading}
              onChange={(e) => setSubheading(e.target.value)}
              className="input"
            >
              <option value="">All</option>
              {subheadings.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="block text-xs font-medium text-muted-foreground mb-1">From</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input" />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-muted-foreground mb-1">To</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input" />
          </label>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setHeading("");
              setSubheading("");
              setFrom("");
              setTo("");
              setFilter("all");
            }}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Reset filters
          </button>
          <button
            type="button"
            disabled={list.length === 0}
            onClick={() =>
              exportHistoryPdf({
                movements: list,
                products,
                from: from || undefined,
                to: to || undefined,
                heading: heading || undefined,
                subheading: subheading || undefined,
              })
            }
            className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" />
            Save as PDF
          </button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">{list.length} entries</p>

      <MovementList items={list} onEmpty="No transactions match these filters." />
    </div>
  );
}
