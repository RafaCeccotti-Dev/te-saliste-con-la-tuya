import { jsPDF } from "jspdf";
import {
  PAYMENT_LABELS,
  type AccountMovement,
  type Client,
  type Sale,
  type SaleItem,
} from "@/types";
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
  y += 7;

  const itemsSubtotal = items.reduce((acc, i) => acc + i.subtotal, 0);
  const discountDiff = Math.round((itemsSubtotal - sale.total) * 100) / 100;
  if (discountDiff > 0.01) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(80);
    doc.text("Subtotal", 14, y);
    doc.text(formatCurrency(itemsSubtotal), pageWidth - 14, y, { align: "right" });
    y += 5.5;
    doc.setTextColor(5, 150, 105);
    doc.text("Descuento", 14, y);
    doc.text(`-${formatCurrency(discountDiff)}`, pageWidth - 14, y, { align: "right" });
    doc.setTextColor(30);
    y += 7;
  }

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

export async function generateClientStatementPdf(
  client: Client,
  movements: AccountMovement[]
) {
  const doc = new jsPDF({ unit: "mm", format: "a5" });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 16;

  // Encabezado
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("TE SALISTE CON LA TUYA", pageWidth / 2, y, { align: "center" });
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text("FICHA DE CUENTA CORRIENTE", pageWidth / 2, y, { align: "center" });
  y += 6;

  doc.setDrawColor(210);
  doc.line(12, y, pageWidth - 12, y);
  y += 7;

  // Datos del cliente
  doc.setTextColor(30);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text(`Cliente: ${client.name}`, 12, y);
  doc.setFont("helvetica", "normal");
  doc.text(formatDateTime(new Date().toISOString()), pageWidth - 12, y, {
    align: "right",
  });
  y += 5.5;

  if (client.phone) {
    doc.text(`Teléfono: ${client.phone}`, 12, y);
    y += 5.5;
  }

  // Saldo actual destacado
  y += 2;
  doc.setFillColor(244, 244, 245);
  doc.rect(12, y - 4.5, pageWidth - 24, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("SALDO ACTUAL", 15, y + 2);
  if (client.balance > 0) {
    doc.setTextColor(190, 18, 60);
  } else {
    doc.setTextColor(5, 150, 105);
  }
  doc.text(formatCurrency(client.balance), pageWidth - 15, y + 2, {
    align: "right",
  });
  doc.setTextColor(30);
  y += 12;

  // Tabla de movimientos
  doc.setFillColor(244, 244, 245);
  doc.rect(12, y - 4, pageWidth - 24, 7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Fecha", 14, y);
  doc.text("Detalle", 46, y);
  doc.text("Monto", pageWidth - 14, y, { align: "right" });
  y += 6;

  doc.setFont("helvetica", "normal");
  if (movements.length === 0) {
    doc.setTextColor(110);
    doc.text("Sin movimientos registrados.", 14, y);
    y += 6;
  } else {
    for (const m of movements) {
      const dateStr = formatDateTime(m.created_at).slice(0, 10);
      const label = m.description || (m.type === "pago" ? "Pago" : "Cargo");
      const lines = doc.splitTextToSize(label, pageWidth - 84);
      const sign = m.type === "pago" ? "-" : "+";

      doc.setTextColor(80);
      doc.text(dateStr, 14, y);
      doc.setTextColor(30);
      doc.text(lines, 46, y);
      if (m.type === "pago") {
        doc.setTextColor(5, 150, 105);
      } else {
        doc.setTextColor(190, 18, 60);
      }
      doc.setFont("helvetica", "bold");
      doc.text(`${sign}${formatCurrency(m.amount)}`, pageWidth - 14, y, {
        align: "right",
      });
      doc.setFont("helvetica", "normal");
      doc.setTextColor(30);

      y += Math.max(6, lines.length * 4.5 + 1.5);
      if (y > 185) {
        doc.addPage();
        y = 16;
      }
    }
  }

  // Pie
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(120);
  doc.text("¡Gracias por tu confianza!", pageWidth / 2, Math.max(y + 10, 194), {
    align: "center",
  });

  const safeName = client.name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const fileName = `cuenta-corriente-${safeName || "cliente"}.pdf`;

  const blob = doc.output("blob");
  const file = new File([blob], fileName, { type: "application/pdf" });

  // En celu (iPhone/Android) abre el menú nativo para enviarlo directo por WhatsApp como PDF
  if (
    typeof navigator !== "undefined" &&
    navigator.canShare &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: `Cuenta Corriente - ${client.name}`,
      });
      return;
    } catch {
      // Si el usuario cancela, no descargamos de más
      return;
    }
  }

  // Fallback en PC: descarga el PDF listo para adjuntar en WhatsApp Web
  doc.save(fileName);
}
