import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  PackagePlus,
  Send,
  Boxes,
  LogOut,
  ListOrdered,
  Tags,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { signOut, useSession } from "@/lib/auth-store";
import { useSelectedWarehouseId, useWarehouses } from "@/lib/warehouse-store";

const iconUrl = "/icon-512.png";

const tabs = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/incoming", label: "In", icon: PackagePlus },
  { to: "/outgoing", label: "Out", icon: Send },
  { to: "/inventory", label: "Stock", icon: Boxes },
  { to: "/products", label: "Items", icon: Tags },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/transactions", label: "History", icon: ListOrdered },
] as const;

export function AppLayout({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { session } = useSession();
  const email = session?.user.email ?? "";
  const warehouses = useWarehouses();
  const selectedId = useSelectedWarehouseId();
  const location = warehouses.find((w) => w.id === selectedId)?.name ?? "All locations";

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-10 bg-primary text-primary-foreground shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <img src={iconUrl} alt="" className="h-9 w-9 rounded-lg bg-white/10 p-1" />
          <div className="flex-1 min-w-0">
            <h1 className="font-semibold text-sm leading-tight truncate">Saaki Vriksh Beverages</h1>
            <p className="text-[11px] opacity-75 leading-tight truncate">
              {location}
              {email ? ` · ${email}` : ""}
            </p>
          </div>
          <button
            onClick={() => {
              void signOut();
            }}
            aria-label="Sign out"
            className="p-2 rounded-lg hover:bg-white/10 transition"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-5">{children}</main>

      <nav className="fixed bottom-0 inset-x-0 bg-card border-t border-border safe-area-pb">
        <div className="max-w-3xl mx-auto grid grid-cols-7">
          {tabs.map((t) => {
            const active = pathname === t.to;
            const Icon = t.icon;
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`flex flex-col items-center gap-1 py-3 text-[11px] font-medium transition ${
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
