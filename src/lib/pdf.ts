import { jsPDF } from "jspdf";
import { PAYMENT_LABELS, type Sale, type SaleItem } from "@/types";
import { formatCurrency, formatDateTime } from "./format";

export function generateSaleReceiptPdf(sale: Sale, items: SaleItem[]) {
  const doc = new jsPDF({ unit: "mm", format: "a5" });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 16;

  // Encabezado del local
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("TE SALISTE CON LA TUYA", pageWidth / 2, y, { align: "center" });
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text("COMPROBANTE DE VENTA — NO VÁLIDO COMO FACTURA", pageWidth / 2, y, {
    align: "center",
  });
  y += 6;

  doc.setDrawColor(210);
  doc.line(12, y, pageWidth - 12, y);
  y += 7;

  // Datos de la venta
  doc.setTextColor(30);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text(`Comprobante N° ${String(sale.receipt_number).padStart(5, "0")}`, 12, y);
  doc.setFont("helvetica", "normal");
  doc.text(formatDateTime(sale.created_at), pageWidth - 12, y, { align: "right" });
  y += 6;

  doc.text(
    `Cliente: ${sale.customer_name?.trim() || "Consumidor Final"}`,
    12,
    y
  );
  y += 5.5;
  doc.text(
    `Forma de pago: ${PAYMENT_LABELS[sale.payment_method] || sale.payment_method}`,
    12,
    y
  );
  y += 7;

  // Tabla de productos
  doc.setFillColor(244, 244, 245);
  doc.rect(12, y - 4, pageWidth - 24, 7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Producto", 14, y);
  doc.text("Cant.", pageWidth - 52, y, { align: "right" });
  doc.text("Unit.", pageWidth - 32, y, { align: "right" });
  doc.text("Subtotal", pageWidth - 14, y, { align: "right" });
  y += 6;

  doc.setFont("helvetica", "normal");
  for (const item of items) {
    const variant = [item.size, item.color].filter(Boolean).join(" / ");
    const label = variant ? `${item.product_name} (${variant})` : item.product_name;
    const lines = doc.splitTextToSize(label, pageWidth - 74);

    doc.text(lines, 14, y);
    doc.text(String(item.quantity), pageWidth - 52, y, { align: "right" });
    doc.text(formatCurrency(item.unit_price), pageWidth - 32, y, { align: "right" });
    doc.text(formatCurrency(item.subtotal), pageWidth - 14, y, { align: "right" });

    y += Math.max(6, lines.length * 4.5 + 1.5);

    if (y > 180) {
      doc.addPage();
      y = 16;
    }
  }

  y += 2;
  doc.setDrawColor(210);
  doc.line(12, y, pageWidth - 12, y);
  y += 8;

  // Total
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("TOTAL", 14, y);
  doc.text(formatCurrency(sale.total), pageWidth - 14, y, { align: "right" });
  y += 8;

  if (sale.notes) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(90);
    doc.text(`Nota: ${sale.notes}`, 14, y);
    y += 7;
  }

  // Pie
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(120);
  doc.text("¡Gracias por tu compra!", pageWidth / 2, Math.max(y + 8, 194), {
    align: "center",
  });

  const fileName = `comprobante-${String(sale.receipt_number).padStart(5, "0")}.pdf`;

  // Abre en nueva pestaña (en PC permite imprimir/guardar; en iPhone Safari abre visor para compartir por WhatsApp)
  const blobUrl = doc.output("bloburl");
  const opened = window.open(blobUrl, "_blank");
  if (!opened) {
    doc.save(fileName);
  }
}
