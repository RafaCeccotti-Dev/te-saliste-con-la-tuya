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
  const ticketWidth = 80; // 80mm impresora térmica de tickets
  const margin = 4;
  const contentWidth = ticketWidth - margin * 2;

  const itemsSubtotal = items.reduce((acc, i) => acc + i.subtotal, 0);
  const discountDiff = Math.round((itemsSubtotal - sale.total) * 100) / 100;
  const hasDiscount = discountDiff > 0.01;

  // Estimamos alto dinámico para que la ticketera corte justo al final
  const estimatedHeight =
    68 +
    items.length * 14 +
    (hasDiscount ? 12 : 0) +
    (sale.notes ? 10 : 0);

  const doc = new jsPDF({
    unit: "mm",
    format: [ticketWidth, Math.max(95, estimatedHeight)],
  });

  let y = 8;

  // Encabezado del local (negro puro para papel térmico)
  doc.setTextColor(0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("TE SALISTE CON LA TUYA", ticketWidth / 2, y, { align: "center" });
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text("COMPROBANTE NO VÁLIDO COMO FACTURA", ticketWidth / 2, y, {
    align: "center",
  });
  y += 4;

  doc.setDrawColor(0);
  doc.setLineWidth(0.3);
  doc.line(margin, y, ticketWidth - margin, y);
  y += 5;

  // Datos de la venta
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text(`Ticket N° ${String(sale.receipt_number).padStart(5, "0")}`, margin, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(formatDateTime(sale.created_at), ticketWidth - margin, y, {
    align: "right",
  });
  y += 5;

  doc.setFontSize(8.5);
  const clienteLines = doc.splitTextToSize(
    `Cliente: ${sale.customer_name?.trim() || "Consumidor Final"}`,
    contentWidth
  );
  doc.text(clienteLines, margin, y);
  y += clienteLines.length * 4 + 1;

  doc.text(
    `Pago: ${PAYMENT_LABELS[sale.payment_method] || sale.payment_method}`,
    margin,
    y
  );
  y += 4;

  doc.line(margin, y, ticketWidth - margin, y);
  y += 4.5;

  // Encabezado de ítems
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("ARTÍCULO", margin, y);
  doc.text("IMPORTE", ticketWidth - margin, y, { align: "right" });
  y += 2;
  doc.line(margin, y, ticketWidth - margin, y);
  y += 4.5;

  // Ítems en 2 líneas (nombre arriba, cant x unit + subtotal abajo)
  for (const item of items) {
    const variant = [item.size, item.color].filter(Boolean).join(" / ");
    const label = variant
      ? `${item.product_name} (${variant})`
      : item.product_name;
    const lines = doc.splitTextToSize(label, contentWidth);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text(lines, margin, y);
    y += lines.length * 3.8 + 0.8;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(
      `${item.quantity} x ${formatCurrency(item.unit_price)}`,
      margin,
      y
    );
    doc.setFont("helvetica", "bold");
    doc.text(formatCurrency(item.subtotal), ticketWidth - margin, y, {
      align: "right",
    });
    y += 5;
  }

  doc.line(margin, y, ticketWidth - margin, y);
  y += 5;

  if (hasDiscount) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Subtotal", margin, y);
    doc.text(formatCurrency(itemsSubtotal), ticketWidth - margin, y, {
      align: "right",
    });
    y += 4.5;

    doc.text("Descuento", margin, y);
    doc.text(`-${formatCurrency(discountDiff)}`, ticketWidth - margin, y, {
      align: "right",
    });
    y += 5.5;
  }

  // Total
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("TOTAL", margin, y);
  doc.text(formatCurrency(sale.total), ticketWidth - margin, y, {
    align: "right",
  });
  y += 6;

  if (sale.notes) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const noteLines = doc.splitTextToSize(`Nota: ${sale.notes}`, contentWidth);
    doc.text(noteLines, margin, y);
    y += noteLines.length * 3.8 + 2;
  }

  doc.line(margin, y, ticketWidth - margin, y);
  y += 5;

  // Pie
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("¡Gracias por tu compra!", ticketWidth / 2, y, {
    align: "center",
  });

  const fileName = `ticket-${String(sale.receipt_number).padStart(5, "0")}.pdf`;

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
