import { createFileRoute } from "@tanstack/react-router";
import { Gate } from "@/components/Gate";
import { AppLayout } from "@/components/AppLayout";
import { MovementForm, MovementList } from "@/components/MovementForm";

export const Route = createFileRoute("/outgoing")({
  head: () => ({
    meta: [
      { title: "Outgoing stock · Saaki Vriksh Beverages" },
      { name: "description", content: "Log outgoing stock to customers." },
    ],
  }),
  component: () => (
    <Gate>
      <AppLayout>
        <div className="space-y-5">
          <MovementForm type="out" />
          <div>
            <h2 className="font-semibold mb-2">Outgoing history</h2>
            <MovementList
              filter={(m) => m.type === "out"}
              onEmpty="No outgoing stock recorded yet."
            />
          </div>
        </div>
      </AppLayout>
    </Gate>
  ),
});
