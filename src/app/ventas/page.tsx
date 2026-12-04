"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  FileText,
  ShoppingCart,
  CheckCircle2,
  X,
} from "lucide-react";
import { getProducts } from "@/services/products";
import { getClients } from "@/services/clients";
import { createSale, getRecentSales } from "@/services/sales";
import { isSupabaseConfigured } from "@/lib/supabase";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { generateSaleReceiptPdf } from "@/lib/pdf";
import {
  PAYMENT_LABELS,
  type Client,
  type PaymentMethod,
  type Product,
  type Sale,
} from "@/types";

interface CartItem {
  product: Product;
  quantity: number;
}

export default function VentasPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [recentSales, setRecentSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("efectivo");
  const [clientId, setClientId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [p, c, s] = await Promise.all([
        getProducts(false),
        getClients(),
        getRecentSales(20),
      ]);
      setProducts(p);
      setClients(c);
      setRecentSales(s);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error cargando datos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!q) return true;
      return (
        (p.code || "").toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.size || "").toLowerCase().includes(q) ||
        (p.color || "").toLowerCase().includes(q)
      );
    });
  }, [products, search]);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          if (next > item.product.stock) return item;
          return { ...item, quantity: next };
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const subtotal = cart.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );
  const parsedDiscount = Math.min(
    100,
    Math.max(0, Number(discountPercent) || 0)
  );
  const discountAmount = Math.round(subtotal * (parsedDiscount / 100) * 100) / 100;
  const total = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

  const handleConfirmSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    const selectedClient = clients.find((c) => c.id === clientId);
    if (paymentMethod === "cuenta_corriente" && !selectedClient) {
      alert("Elegí un cliente para registrar la venta a cuenta corriente.");
      return;
    }

    setSubmitting(true);
    try {
      const { sale, items } = await createSale({
        clientId: selectedClient?.id ?? null,
        customerName: selectedClient?.name ?? (customerName.trim() || null),
        paymentMethod,
        discountPercent: parsedDiscount,
        notes: notes.trim() || undefined,
        items: cart.map((i) => ({
          productId: i.product.id,
          productName: i.product.name,
          size: i.product.size,
          color: i.product.color,
          quantity: i.quantity,
          unitPrice: i.product.price,
        })),
      });

      // Abre automáticamente el PDF comprobante
      generateSaleReceiptPdf(sale, items);

      setCart([]);
      setClientId("");
      setCustomerName("");
      setDiscountPercent("");
      setNotes("");
      setPaymentMethod("efectivo");
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error registrando venta");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
          Ventas
        </h2>
        <p className="text-sm text-zinc-500">
          Tocá todos los artículos que quieras sumar a la misma venta. Al confirmar se descuenta el stock y se abre el PDF.
        </p>
      </div>

      {cart.length > 0 && (
        <div className="lg:hidden flex items-center justify-between gap-3 bg-zinc-950 text-white px-4 py-3 rounded-2xl shadow-sm">
          <div className="text-xs">
            <p className="font-bold">
              {cart.reduce((a, b) => a + b.quantity, 0)} artículo(s) en la venta
            </p>
            <p className="text-zinc-300">Total: {formatCurrency(total)}</p>
          </div>
          <a
            href="#carrito-venta"
            className="bg-amber-400 text-zinc-950 font-bold text-xs px-3.5 py-2 rounded-xl shrink-0"
          >
            Ir a cobrar ↓
          </a>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Catálogo rápido */}
        <div className="lg:col-span-3 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por código (ej: GN01) o nombre..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-zinc-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
            {loading ? (
              <p className="text-sm text-zinc-500 col-span-2 py-8 text-center">
                Cargando productos...
              </p>
            ) : filteredProducts.length === 0 ? (
              <p className="text-sm text-zinc-500 col-span-2 py-8 text-center">
                No se encontraron productos.
              </p>
            ) : (
              filteredProducts.map((p) => {
                const disabled = p.stock <= 0;
                const inCartQty =
                  cart.find((i) => i.product.id === p.id)?.quantity ?? 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => addToCart(p)}
                    className={`text-left bg-white rounded-xl border p-3.5 transition-all ${
                      disabled
                        ? "border-zinc-200 opacity-50 cursor-not-allowed"
                        : inCartQty > 0
                        ? "border-zinc-950 ring-1 ring-zinc-950 bg-zinc-50/70 active:scale-[0.99]"
                        : "border-zinc-200 hover:border-zinc-900 active:scale-[0.99]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          {p.code && (
                            <span className="inline-block font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                              {p.code}
                            </span>
                          )}
                          {inCartQty > 0 && (
                            <span className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-zinc-950 text-white">
                              En venta: {inCartQty}
                            </span>
                          )}
                        </div>
                        <p className="font-semibold text-sm text-zinc-900 leading-snug">
                          {p.name}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-zinc-950 shrink-0">
                        {formatCurrency(p.price)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs text-zinc-500 truncate">
                        {[p.size && `T.${p.size}`, p.color]
                          .filter(Boolean)
                          .join(" · ") || p.category}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          disabled
                            ? "bg-rose-100 text-rose-700"
                            : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {disabled ? "Sin stock" : `Stock ${p.stock}`}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Carrito y cobro */}
        <form
          id="carrito-venta"
          onSubmit={handleConfirmSale}
          className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 p-4 sm:p-5 flex flex-col justify-between space-y-4 h-fit"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-zinc-950 flex items-center gap-2">
                <ShoppingCart className="w-4 h-4" />
                Carrito ({cart.reduce((a, b) => a + b.quantity, 0)})
              </h3>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Vaciar
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="text-xs text-zinc-400 py-6 text-center border border-dashed border-zinc-200 rounded-xl">
                Tocá un producto para sumarlo a la venta.
              </p>
            ) : (
              <div className="divide-y divide-zinc-100 max-h-56 overflow-y-auto">
                {cart.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="py-2.5 flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-900 truncate">
                        {product.name}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {formatCurrency(product.price)} c/u
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(product.id, -1)}
                        className="w-7 h-7 rounded-lg bg-zinc-100 flex items-center justify-center hover:bg-zinc-200"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-semibold text-xs">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(product.id, 1)}
                        className="w-7 h-7 rounded-lg bg-zinc-100 flex items-center justify-center hover:bg-zinc-200"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        className="w-7 h-7 rounded-lg text-rose-600 hover:bg-rose-50 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-zinc-100">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Forma de pago
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm bg-white"
                >
                  {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) => (
                    <option key={m} value={m}>
                      {PAYMENT_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>

              {paymentMethod === "cuenta_corriente" ? (
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Cliente (Cuenta Corriente) *
                  </label>
                  <select
                    required
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm bg-white"
                  >
                    <option value="">Seleccionar cliente...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (Saldo: {formatCurrency(c.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Nombre del cliente (opcional para el PDF)
                  </label>
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Consumidor Final"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Descuento (%)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    placeholder="0%"
                    className="w-24 px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />
                  {[10, 15, 20].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        setDiscountPercent(
                          Number(discountPercent) === pct ? "" : String(pct)
                        )
                      }
                      className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        Number(discountPercent) === pct
                          ? "bg-zinc-950 text-white border-zinc-950"
                          : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Nota (opcional)
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej: Cambio por talle..."
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-200 space-y-2.5">
            {parsedDiscount > 0 && (
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between text-zinc-500">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-emerald-600 font-semibold">
                  <span>Descuento ({parsedDiscount}%)</span>
                  <span>-{formatCurrency(discountAmount)}</span>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-zinc-600">TOTAL</span>
              <span className="text-2xl font-bold text-zinc-950">
                {formatCurrency(total)}
              </span>
            </div>
            <button
              type="submit"
              disabled={cart.length === 0 || submitting}
              className="w-full inline-flex items-center justify-center gap-2 bg-zinc-950 text-white py-3 rounded-xl text-sm font-semibold hover:bg-zinc-800 disabled:opacity-40 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              {submitting
                ? "Registrando venta..."
                : "Confirmar venta y abrir PDF"}
            </button>
          </div>
        </form>
      </div>

      {/* Historial de ventas */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-5">
        <h3 className="font-bold text-zinc-900 mb-3">Últimas ventas</h3>
        {recentSales.length === 0 ? (
          <p className="text-sm text-zinc-400 py-6 text-center">
            Todavía no hay ventas registradas.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {recentSales.map((s) => (
              <div
                key={s.id}
                className="py-3 flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-zinc-900">
                    #{String(s.receipt_number).padStart(5, "0")} ·{" "}
                    {s.customer_name || "Consumidor Final"}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {formatDateTime(s.created_at)} ·{" "}
                    {PAYMENT_LABELS[s.payment_method]}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-bold text-zinc-950">
                    {formatCurrency(s.total)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      generateSaleReceiptPdf(s, s.sale_items ?? [])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold bg-zinc-100 hover:bg-zinc-200 text-zinc-800 px-2.5 py-1.5 rounded-lg"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
