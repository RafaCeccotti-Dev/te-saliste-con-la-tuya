export type PaymentMethod =
  | "efectivo"
  | "transferencia"
  | "tarjeta"
  | "cuenta_corriente";

export interface Product {
  id: string;
  name: string;
  category: string;
  size: string | null;
  color: string | null;
  price: number;
  stock: number;
  min_stock: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string | null;
  notes: string | null;
  balance: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SaleItem {
  id?: string;
  sale_id?: string;
  product_id: string | null;
  product_name: string;
  size?: string | null;
  color?: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  receipt_number: number;
  client_id: string | null;
  customer_name: string | null;
  payment_method: PaymentMethod;
  total: number;
  notes: string | null;
  created_at: string;
  sale_items?: SaleItem[];
}

export interface AccountMovement {
  id: string;
  client_id: string;
  sale_id: string | null;
  type: "cargo" | "pago";
  amount: number;
  description: string | null;
  created_at: string;
}

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  cuenta_corriente: "Cuenta Corriente (Fiado)",
};

export const PRODUCT_CATEGORIES = [
  "Remeras",
  "Pantalones",
  "Buzos / Camperas",
  "Vestidos",
  "Gorras / Accesorios",
  "Calzado",
  "General",
];
