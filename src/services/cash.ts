import { supabase } from "@/lib/supabase";
import type { CashMovement } from "@/types";

export async function getCashMovements(limit = 200): Promise<CashMovement[]> {
  const { data, error } = await supabase
    .from("cash_movements")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []).map((m) => ({
    ...m,
    amount: Number(m.amount),
  }));
}

export async function createCashMovement(input: {
  type: "ingreso" | "egreso";
  category: string;
  amount: number;
  payment_method?: string;
  description?: string;
  sale_id?: string | null;
}): Promise<CashMovement> {
  const { data, error } = await supabase
    .from("cash_movements")
    .insert({
      type: input.type,
      category: input.category.trim() || "General",
      amount: input.amount,
      payment_method: input.payment_method || "efectivo",
      description: input.description?.trim() || null,
      sale_id: input.sale_id ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { ...data, amount: Number(data.amount) };
}

export async function deleteCashMovement(id: string): Promise<void> {
  const { error } = await supabase.from("cash_movements").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
