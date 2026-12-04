export type PaymentMethod =
  | "efectivo"
  | "transferencia"
  | "tarjeta"
  | "cuenta_corriente";

export interface Product {
  id: string;
  code: string | null;
  name: string;
  category: string;
  size: string | null;
  color: string | null;
  price: number;
  cost_price: number;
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

export interface CashMovement {
  id: string;
  type: "ingreso" | "egreso";
  category: string;
  amount: number;
  payment_method: string;
  description: string | null;
  sale_id: string | null;
  created_at: string;
}

export const CASH_INCOME_CATEGORIES = [
  "Venta",
  "Cobro Cuenta Corriente",
  "Aporte / Caja inicial",
  "Otro ingreso",
];

export const CASH_EXPENSE_CATEGORIES = [
  "Compra de mercadería",
  "Alquiler",
  "Servicios (luz, internet, etc.)",
  "Envíos / Fletes",
  "Publicidad / Bolsas / Packaging",
  "Retiro personal",
  "Otros gastos",
];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  cuenta_corriente: "Cuenta Corriente",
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
