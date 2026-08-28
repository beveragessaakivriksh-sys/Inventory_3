import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export type StockPdfRow = {
  product: string;
  heading: string;
  subheading?: string;
  unit: string;
  stock: number;
};

export function exportStockPdf(opts: {
  rows: StockPdfRow[];
  heading?: string;
  subheading?: string;
  warehouse?: string;
}) {
  const { rows, heading, subheading, warehouse } = opts;
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });

  doc.setFontSize(16);
  doc.text("Saaki Vriksh Beverages — Items in stock", 40, 40);

  doc.setFontSize(10);
  doc.text(
    `Date: ${new Date().toLocaleString()}` +
      (warehouse ? `   |   Warehouse: ${warehouse}` : "") +
      (heading ? `   |   Heading: ${heading}` : "") +
      (subheading ? `   |   Subheading: ${subheading}` : ""),
    40,
    58,
  );

  const sorted = [...rows].sort(
    (a, b) =>
      a.heading.localeCompare(b.heading) ||
      (a.subheading ?? "").localeCompare(b.subheading ?? "") ||
      a.product.localeCompare(b.product),
  );

  autoTable(doc, {
    startY: 74,
    head: [["Heading", "Subheading", "Product", "In stock", "Unit"]],
    body: sorted.map((r) => [
      r.heading,
      r.subheading ?? "—",
      r.product,
      String(r.stock),
      r.unit,
    ]),
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [22, 101, 52] },
    theme: "grid",
  });

  const endY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 74;
  doc.setFontSize(10);
  doc.text(
    `Products: ${sorted.length}    Total quantity: ${sorted.reduce((s, r) => s + r.stock, 0)}`,
    40,
    endY + 20,
  );

  doc.save(`saaki-vriksh-stock-${new Date().toISOString().slice(0, 10)}.pdf`);
}
