import { supabase } from "@/lib/supabase";
import type { Product } from "@/types";

export async function getProducts(includeInactive = false): Promise<Product[]> {
  let query = supabase
    .from("products")
    .select("*")
    .order("active", { ascending: false })
    .order("name", { ascending: true });

  if (!includeInactive) {
    query = query.eq("active", true);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => ({
    ...p,
    price: Number(p.price),
    cost_price: Number(p.cost_price ?? 0),
  }));
}

export async function createProduct(input: {
  code?: string;
  name: string;
  category: string;
  size?: string;
  color?: string;
  price: number;
  cost_price?: number;
  stock: number;
  min_stock?: number;
}): Promise<Product> {
  const { data, error } = await supabase
    .from("products")
    .insert({
      code: input.code?.trim().toUpperCase() || null,
      name: input.name.trim(),
      category: input.category.trim() || "General",
      size: input.size?.trim() || null,
      color: input.color?.trim() || null,
      price: input.price,
      cost_price: input.cost_price ?? 0,
      stock: input.stock,
      min_stock: input.min_stock ?? 2,
      active: true,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { ...data, price: Number(data.price), cost_price: Number(data.cost_price ?? 0) };
}

export async function updateProduct(
  id: string,
  input: Partial<Pick<Product, "code" | "name" | "category" | "size" | "color" | "price" | "cost_price" | "stock" | "min_stock" | "active">>
): Promise<Product> {
  const { data, error } = await supabase
    .from("products")
    .update(input)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { ...data, price: Number(data.price), cost_price: Number(data.cost_price ?? 0) };
}

/** Suma (o resta) unidades al stock actual — ideal para reponer mercadería cuando llega a 0. */
export async function adjustProductStock(id: string, delta: number): Promise<Product> {
  const { data: current, error: fetchError } = await supabase
    .from("products")
    .select("stock")
    .eq("id", id)
    .single();

  if (fetchError) throw new Error(fetchError.message);

  const nextStock = Math.max(0, Number(current.stock) + delta);
  return updateProduct(id, { stock: nextStock });
}

/** Baja lógica o reactivación (mantiene intacto el historial de ventas). */
export async function toggleProductActive(id: string, active: boolean): Promise<Product> {
  return updateProduct(id, { active });
}
