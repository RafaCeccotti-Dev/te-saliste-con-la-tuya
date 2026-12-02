import { supabase } from "@/lib/supabase";
import { createCashMovement } from "./cash";
import type { AccountMovement, Client } from "@/types";

export async function getClients(): Promise<Client[]> {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("active", true)
    .order("balance", { ascending: false })
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map((c) => ({
    ...c,
    balance: Number(c.balance),
  }));
}

export async function createClient(input: {
  name: string;
  phone?: string;
  notes?: string;
}): Promise<Client> {
  const { data, error } = await supabase
    .from("clients")
    .insert({
      name: input.name.trim(),
      phone: input.phone?.trim() || null,
      notes: input.notes?.trim() || null,
      balance: 0,
      active: true,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { ...data, balance: Number(data.balance) };
}

export async function getClientMovements(clientId: string): Promise<AccountMovement[]> {
  const { data, error } = await supabase
    .from("account_movements")
    .select("*")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map((m) => ({
    ...m,
    amount: Number(m.amount),
  }));
}

export async function registerAccountMovement(input: {
  clientId: string;
  type: "cargo" | "pago";
  amount: number;
  description?: string;
  saleId?: string | null;
}): Promise<{ movement: AccountMovement; newBalance: number }> {
  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("balance")
    .eq("id", input.clientId)
    .single();

  if (clientError) throw new Error(clientError.message);

  const currentBalance = Number(client.balance);
  const newBalance =
    input.type === "cargo"
      ? currentBalance + input.amount
      : Math.max(0, currentBalance - input.amount);

  const { data: movement, error: movError } = await supabase
    .from("account_movements")
    .insert({
      client_id: input.clientId,
      sale_id: input.saleId ?? null,
      type: input.type,
      amount: input.amount,
      description:
        input.description?.trim() ||
        (input.type === "pago" ? "Pago registrado" : "Cargo en cuenta corriente"),
    })
    .select()
    .single();

  if (movError) throw new Error(movError.message);

  const { error: updateError } = await supabase
    .from("clients")
    .update({ balance: newBalance })
    .eq("id", input.clientId);

  if (updateError) throw new Error(updateError.message);

  // Si es un pago, registrarlo automáticamente como ingreso en Caja
  if (input.type === "pago") {
    try {
      const { data: clientInfo } = await supabase
        .from("clients")
        .select("name")
        .eq("id", input.clientId)
        .single();
      await createCashMovement({
        type: "ingreso",
        category: "Cobro Cuenta Corriente",
        amount: input.amount,
        payment_method: "efectivo",
        description: `${clientInfo?.name || "Cliente"}${
          input.description?.trim() ? ` · ${input.description.trim()}` : ""
        }`,
      });
    } catch {
      // No bloquear el pago si todavía no se creó cash_movements
    }
  }

  return {
    movement: { ...movement, amount: Number(movement.amount) },
    newBalance,
  };
}
