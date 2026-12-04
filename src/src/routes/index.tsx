import { createFileRoute, Link } from "@tanstack/react-router";
import { Gate } from "@/components/Gate";
import { AppLayout } from "@/components/AppLayout";
import { computeInventory, useMovements } from "@/lib/inventory-store";
import { useProducts } from "@/lib/products-store";
import { WarehousePicker } from "@/components/WarehousePicker";

import { PackagePlus, Send, TrendingUp, Boxes } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · Saaki Vriksh Beverages" },
      { name: "description", content: "Stock overview for Saaki Vriksh Beverages" },
    ],
  }),
  component: () => (
    <Gate>
      <AppLayout>
        <Dashboard />
      </AppLayout>
    </Gate>
  ),
});

function Dashboard() {
  const movements = useMovements();
  const products = useProducts();
  const inventory = computeInventory(movements, products);


  const totalIn = movements.filter((m) => m.type === "in").reduce((s, m) => s + m.quantity, 0);
  const totalOut = movements.filter((m) => m.type === "out").reduce((s, m) => s + m.quantity, 0);
  const totalStock = inventory.reduce((s, r) => s + r.stock, 0);
  const skuCount = inventory.filter((r) => r.stock > 0).length;

  const recent = movements.slice(0, 5);
  const topStock = [...inventory].sort((a, b) => b.stock - a.stock).slice(0, 5);

  return (
    <div className="space-y-5">
      <WarehousePicker />

      <section className="grid grid-cols-2 gap-3">
        <Stat label="In stock" value={totalStock} icon={Boxes} tone="primary" />
        <Stat label="SKUs" value={skuCount} icon={TrendingUp} />
        <Stat label="Total incoming" value={totalIn} icon={PackagePlus} />
        <Stat label="Total outgoing" value={totalOut} icon={Send} tone="destructive" />
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Link
          to="/incoming"
          className="bg-primary text-primary-foreground rounded-2xl p-4 flex flex-col gap-2 shadow-sm hover:opacity-90 transition"
        >
          <PackagePlus className="h-5 w-5" />
          <span className="font-medium text-sm">Add incoming</span>
        </Link>
        <Link
          to="/outgoing"
          className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-2 shadow-sm hover:bg-accent transition"
        >
          <Send className="h-5 w-5 text-primary" />
          <span className="font-medium text-sm text-card-foreground">Add outgoing</span>
        </Link>
      </section>

      <section>
        <SectionHeader title="Current inventory" linkTo="/inventory" linkLabel="View all" />
        {topStock.length === 0 ? (
          <EmptyCard text="No inventory yet. Add incoming stock to get started." />
        ) : (
          <ul className="space-y-2">
            {topStock.map((r) => (
              <li
                key={r.product + r.unit}
                className="bg-card border border-border rounded-xl p-3 flex items-center justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium text-sm text-card-foreground truncate">{r.product}</p>
                  <p className="text-xs text-muted-foreground">
                    +{r.inQty} in · −{r.outQty} out
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`font-semibold text-sm ${r.stock <= 0 ? "text-destructive" : "text-primary"}`}
                  >
                    {r.stock}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{r.unit}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionHeader title="Recent activity" />
        {recent.length === 0 ? (
          <EmptyCard text="No activity yet." />
        ) : (
          <ul className="space-y-2">
            {recent.map((m) => (
              <li
                key={m.id}
                className="bg-card border border-border rounded-xl p-3 flex items-center justify-between"
              >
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
                    <p className="font-medium text-sm text-card-foreground truncate">
                      {m.product}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {m.party} · {new Date(m.date).toLocaleDateString()}
                  </p>
                </div>
                <p className="font-semibold text-sm text-card-foreground shrink-0">
                  {m.type === "in" ? "+" : "−"}
                  {m.quantity} {m.unit}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "primary" | "destructive";
}) {
  const toneClass =
    tone === "primary"
      ? "text-primary"
      : tone === "destructive"
        ? "text-destructive"
        : "text-foreground";
  return (
    <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4" />
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className={`mt-2 text-2xl font-bold tabular-nums ${toneClass}`}>{value}</p>
    </div>
  );
}

function SectionHeader({
  title,
  linkTo,
  linkLabel,
}: {
  title: string;
  linkTo?: "/inventory" | "/incoming" | "/outgoing";
  linkLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between mb-2">
      <h2 className="font-semibold text-card-foreground">{title}</h2>
      {linkTo && (
        <Link to={linkTo} className="text-xs font-medium text-primary hover:underline">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

function EmptyCard({ text }: { text: string }) {
  return (
    <div className="text-center text-sm text-muted-foreground py-8 border border-dashed border-border rounded-2xl">
      {text}
    </div>
  );
}
