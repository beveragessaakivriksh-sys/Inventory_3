import { useState } from "react";
import { MapPin, Plus, Pencil, Trash2, Check, X } from "lucide-react";
import {
  addWarehouse,
  deleteWarehouse,
  setSelectedWarehouse,
  updateWarehouse,
  useSelectedWarehouseId,
  useWarehouses,
} from "@/lib/warehouse-store";

export function WarehousePicker() {
  const warehouses = useWarehouses();
  const selectedId = useSelectedWarehouseId();
  const [manage, setManage] = useState(false);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<void>) {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  return (
    <section className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-3">
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-primary" />
        <span className="text-xs font-medium text-muted-foreground flex-1">Warehouse location</span>
        <button
          type="button"
          onClick={() => setManage((v) => !v)}
          className="text-xs font-medium text-primary hover:underline"
        >
          {manage ? "Done" : "Manage"}
        </button>
      </div>

      <select
        value={selectedId ?? ""}
        onChange={(e) => setSelectedWarehouse(e.target.value || null)}
        className="input w-full"
      >
        <option value="">All locations</option>
        {warehouses.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </select>

      <p className="text-[11px] text-muted-foreground">
        {selectedId
          ? "Stock, history and new entries apply to this location."
          : "Showing combined data for all locations. New entries are not tied to a location."}
      </p>

      {manage && (
        <div className="space-y-2 pt-1 border-t border-border">
          <ul className="space-y-2 pt-2">
            {warehouses.map((w) => (
              <li key={w.id} className="flex items-center gap-2">
                {editingId === w.id ? (
                  <>
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="input flex-1"
                    />
                    <button
                      type="button"
                      aria-label="Save"
                      className="p-2 text-primary"
                      onClick={() =>
                        void run(async () => {
                          if (!editName.trim()) return;
                          await updateWarehouse(w.id, editName);
                          setEditingId(null);
                        })
                      }
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Cancel"
                      className="p-2 text-muted-foreground"
                      onClick={() => setEditingId(null)}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm text-card-foreground truncate">{w.name}</span>
                    <button
                      type="button"
                      aria-label={`Rename ${w.name}`}
                      className="p-2 text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        setEditingId(w.id);
                        setEditName(w.name);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${w.name}`}
                      className="p-2 text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        if (!confirm(`Delete "${w.name}"? Entries stay but lose this location.`))
                          return;
                        void run(() => deleteWarehouse(w.id));
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New warehouse name"
              className="input flex-1"
            />
            <button
              type="button"
              className="inline-flex items-center gap-1 h-10 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition disabled:opacity-50"
              disabled={!newName.trim()}
              onClick={() =>
                void run(async () => {
                  await addWarehouse(newName);
                  setNewName("");
                })
              }
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
    </section>
  );
}
