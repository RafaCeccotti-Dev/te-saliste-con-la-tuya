import { formatCurrency, formatDateTime } from "./format";
import type { AccountMovement, Client } from "@/types";

function normalizeArgPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("549")) return digits;
  if (digits.startsWith("54")) return `549${digits.slice(2)}`;
  if (digits.startsWith("0")) return `549${digits.slice(1)}`;
  if (digits.length === 10) return `549${digits}`;
  return digits;
}

export function buildClientWhatsAppUrl(
  client: Client,
  movements: AccountMovement[]
): string {
  const lines: string[] = [
    `*TE SALISTE CON LA TUYA*`,
    `_Resumen de Cuenta Corriente_`,
    ``,
    `Hola *${client.name}*! Te paso el detalle actualizado de tu cuenta:`,
    ``,
    `*Saldo actual:* ${formatCurrency(client.balance)}`,
  ];

  if (movements.length > 0) {
    lines.push(``, `*Últimos movimientos:*`);
    for (const m of movements.slice(0, 10)) {
      const sign = m.type === "pago" ? "-" : "+";
      const label = m.description || (m.type === "pago" ? "Pago" : "Compra");
      const date = formatDateTime(m.created_at).split(",")[0];
      lines.push(`• ${date} · ${label}: ${sign}${formatCurrency(m.amount)}`);
    }
  }

  lines.push(``, `¡Muchas gracias! 🖤`);

  const text = encodeURIComponent(lines.join("\n"));
  const cleanPhone = client.phone ? normalizeArgPhone(client.phone) : "";

  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}
