import { supabase } from "@/lib/supabase";
import { createCashMovement } from "./cash";
import { registerAccountMovement } from "./clients";
import { adjustProductStock } from "./products";
import type { PaymentMethod, Sale, SaleItem } from "@/types";

export async function getRecentSales(limit = 30): Promise<Sale[]> {
  const { data, error } = await supabase
    .from("sales")
    .select("*, sale_items(*)")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);

  return (data ?? []).map((s) => ({
    ...s,
    total: Number(s.total),
    sale_items: (s.sale_items ?? []).map((item: SaleItem) => ({
      ...item,
      unit_price: Number(item.unit_price),
      subtotal: Number(item.subtotal),
    })),
  }));
}

export async function createSale(input: {
  clientId?: string | null;
  customerName?: string | null;
  paymentMethod: PaymentMethod;
  discountPercent?: number;
  notes?: string;
  items: Array<{
    productId: string;
    productName: string;
    size?: string | null;
    color?: string | null;
    quantity: number;
    unitPrice: number;
  }>;
}): Promise<{ sale: Sale; items: SaleItem[] }> {
  if (input.items.length === 0) {
    throw new Error("Agregá al menos un producto para registrar la venta.");
  }

  if (input.paymentMethod === "cuenta_corriente" && !input.clientId) {
    throw new Error("Para vender a cuenta corriente tenés que elegir un cliente.");
  }

  const subtotal = input.items.reduce(
    (acc, item) => acc + item.quantity * item.unitPrice,
    0
  );
  const pct = Math.min(100, Math.max(0, Number(input.discountPercent) || 0));
  const discountAmount = Math.round(subtotal * (pct / 100) * 100) / 100;
  const total = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

  const discountTag = pct > 0 ? `Descuento ${pct}%` : "";
  const combinedNotes = [discountTag, input.notes?.trim() || ""]
    .filter(Boolean)
    .join(" · ");

  // 1. Crear venta
  const { data: saleData, error: saleError } = await supabase
    .from("sales")
    .insert({
      client_id: input.clientId || null,
      customer_name: input.customerName?.trim() || null,
      payment_method: input.paymentMethod,
      total,
      notes: combinedNotes || null,
    })
    .select()
    .single();

  if (saleError) throw new Error(saleError.message);

  // 2. Insertar ítems
  const itemsToInsert = input.items.map((item) => ({
    sale_id: saleData.id,
    product_id: item.productId,
    product_name: item.productName,
    size: item.size || null,
    color: item.color || null,
    quantity: item.quantity,
    unit_price: item.unitPrice,
    subtotal: item.quantity * item.unitPrice,
  }));

  const { data: insertedItems, error: itemsError } = await supabase
    .from("sale_items")
    .insert(itemsToInsert)
    .select();

  if (itemsError) throw new Error(itemsError.message);

  // 3. Descontar stock de cada producto
  for (const item of input.items) {
    await adjustProductStock(item.productId, -item.quantity);
  }

  // 4. Si es cuenta corriente, sumar deuda al cliente; si se cobró en el acto, sumar a Caja
  if (input.paymentMethod === "cuenta_corriente" && input.clientId) {
    await registerAccountMovement({
      clientId: input.clientId,
      type: "cargo",
      amount: total,
      saleId: saleData.id,
      description: `Venta #${String(saleData.receipt_number).padStart(5, "0")}`,
    });
  } else {
    try {
      await createCashMovement({
        type: "ingreso",
        category: "Venta",
        amount: total,
        payment_method: input.paymentMethod,
        sale_id: saleData.id,
        description: `Venta #${String(saleData.receipt_number).padStart(5, "0")}${
          input.customerName?.trim() ? ` · ${input.customerName.trim()}` : ""
        }`,
      });
    } catch {
      // No bloquear la venta si todavía no se creó la tabla cash_movements
    }
  }

  const sale: Sale = {
    ...saleData,
    total: Number(saleData.total),
  };

  const items: SaleItem[] = (insertedItems ?? []).map((i) => ({
    ...i,
    unit_price: Number(i.unit_price),
    subtotal: Number(i.subtotal),
  }));

  return { sale, items };
}
