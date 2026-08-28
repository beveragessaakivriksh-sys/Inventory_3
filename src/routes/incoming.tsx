import { createFileRoute } from "@tanstack/react-router";
import { Gate } from "@/components/Gate";
import { AppLayout } from "@/components/AppLayout";
import { MovementForm, MovementList } from "@/components/MovementForm";

export const Route = createFileRoute("/incoming")({
  head: () => ({
    meta: [
      { title: "Incoming stock · Saaki Vriksh Beverages" },
      { name: "description", content: "Log incoming stock from suppliers." },
    ],
  }),
  component: () => (
    <Gate>
      <AppLayout>
        <div className="space-y-5">
          <MovementForm type="in" />
          <div>
            <h2 className="font-semibold mb-2">Incoming history</h2>
            <MovementList
              filter={(m) => m.type === "in"}
              onEmpty="No incoming stock recorded yet."
            />
          </div>
        </div>
      </AppLayout>
    </Gate>
  ),
});
