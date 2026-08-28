import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { StockMovement } from "@/lib/inventory-store";
import type { Product } from "@/lib/products-store";
import { productFor } from "@/lib/inventory-store";

export function exportHistoryPdf(opts: {
  movements: StockMovement[];
  products: Product[];
  from?: string;
  to?: string;
  heading?: string;
  subheading?: string;
}) {
  const { movements, products, from, to, heading, subheading } = opts;
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFontSize(16);
  doc.text("Saaki Vriksh Beverages — Stock history", 40, 40);

  const rangeLabel = `${from ? new Date(from).toLocaleDateString() : "start"} to ${
    to ? new Date(to).toLocaleDateString() : "today"
  }`;
  doc.setFontSize(10);
  doc.text(
    `Period: ${rangeLabel}` +
      (heading ? `   |   Heading: ${heading}` : "") +
      (subheading ? `   |   Subheading: ${subheading}` : ""),
    40,
    58,
  );

  const body = movements.map((m) => {
    const p = productFor(m, products);
    return [
      new Date(m.date).toLocaleString(),
      m.type === "in" ? "IN" : "OUT",
      p?.heading ?? "Uncategorized",
      p?.subheading ?? "—",
      m.product,
      `${m.type === "in" ? "+" : "-"}${m.quantity} ${m.unit}`,
      m.party,
      m.note ?? "",
      m.user ?? "",
    ];
  });

  autoTable(doc, {
    startY: 74,
    head: [["Date", "Type", "Heading", "Subheading", "Product", "Qty", "Party", "Note", "By"]],
    body,
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [22, 101, 52] },
    theme: "grid",
  });

  const totalIn = movements.filter((m) => m.type === "in").reduce((s, m) => s + m.quantity, 0);
  const totalOut = movements.filter((m) => m.type === "out").reduce((s, m) => s + m.quantity, 0);
  const endY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 74;
  doc.setFontSize(10);
  doc.text(
    `Entries: ${movements.length}    Total in: ${totalIn}    Total out: ${totalOut}`,
    40,
    endY + 20,
  );

  doc.save(`saaki-vriksh-history-${from || "start"}-to-${to || "today"}.pdf`);
}
