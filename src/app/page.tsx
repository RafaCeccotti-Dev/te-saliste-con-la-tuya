"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package,
  ShoppingBag,
  Users,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { getProducts } from "@/services/products";
import { getClients } from "@/services/clients";
import { getRecentSales } from "@/services/sales";
import { isSupabaseConfigured } from "@/lib/supabase";
import { formatCurrency } from "@/lib/format";
import type { Client, Product, Sale } from "@/types";

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    Promise.all([getProducts(false), getClients(), getRecentSales(50)])
      .then(([p, c, s]) => {
        setProducts(p);
        setClients(c);
        setSales(s);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todaySales = sales.filter((s) => s.created_at.slice(0, 10) === todayStr);
  const todayTotal = todaySales.reduce((acc, s) => acc + s.total, 0);
  const lowStock = products.filter((p) => p.stock <= p.min_stock);
  const totalCuentas = clients.reduce((acc, c) => acc + c.balance, 0);

  return (
    <div className="relative space-y-6">
      {/* Logo difuminado de fondo en el Home */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 md:left-64 flex items-center justify-center overflow-hidden z-0"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt=""
          className="w-[340px] sm:w-[460px] max-w-[85vw] object-contain opacity-[0.07] blur-[2px] select-none"
        />
      </div>

      {/* Hero boutique con color */}
      <div className="relative z-10 overflow-hidden rounded-3xl bg-gradient-to-r from-neutral-950 via-rose-950 to-neutral-900 text-white p-5 sm:p-7 shadow-lg">
        <div className="absolute -right-8 -top-8 w-44 h-44 rounded-full bg-rose-500/20 blur-2xl pointer-events-none" />
        <div className="absolute right-16 -bottom-10 w-40 h-40 rounded-full bg-amber-400/20 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300 mb-1">
              Panel de gestión
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              Te Saliste con la Tuya
            </h2>
            <p className="text-sm text-rose-100/80 mt-1">
              Controlá ventas, stock por código, cuentas corrientes y caja en un solo lugar.
            </p>
          </div>
          <Link
            href="/ventas"
            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-white font-bold text-sm px-5 py-3 rounded-2xl shadow-md transition-all shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            Nueva venta
          </Link>
        </div>
      </div>

      {/* KPIs con acentos de color */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white/90 backdrop-blur rounded-2xl border border-emerald-200/80 border-t-4 border-t-emerald-500 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Ventas de hoy
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-neutral-950 mt-2">
            {loading ? "..." : formatCurrency(todayTotal)}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            {todaySales.length} {todaySales.length === 1 ? "venta" : "ventas"} hoy
          </p>
        </div>

        <div className="bg-white/90 backdrop-blur rounded-2xl border border-amber-200/80 border-t-4 border-t-amber-500 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Stock bajo / en 0
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-neutral-950 mt-2">
            {loading ? "..." : lowStock.length}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            de {products.length} productos activos
          </p>
        </div>

        <div className="bg-white/90 backdrop-blur rounded-2xl border border-violet-200/80 border-t-4 border-t-violet-500 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
              Cuentas Corrientes
            </span>
            <div className="w-8 h-8 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-neutral-950 mt-2">
            {loading ? "..." : formatCurrency(totalCuentas)}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            {clients.filter((c) => c.balance > 0).length} clientes con saldo
          </p>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/ventas"
          className="group bg-white/90 backdrop-blur border border-rose-200 rounded-2xl p-4 flex items-center justify-between hover:border-rose-400 hover:shadow-md transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white flex items-center justify-center shadow-xs">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm">Ventas</p>
              <p className="text-xs text-neutral-500">Comprobante PDF</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-rose-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          href="/stock"
          className="group bg-white/90 backdrop-blur border border-amber-200 rounded-2xl p-4 flex items-center justify-between hover:border-amber-400 hover:shadow-md transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-xs">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm">Stock</p>
              <p className="text-xs text-neutral-500">Por código y talle</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-500 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          href="/cuenta-corriente"
          className="group bg-white/90 backdrop-blur border border-violet-200 rounded-2xl p-4 flex items-center justify-between hover:border-violet-400 hover:shadow-md transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white flex items-center justify-center shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm">Cuentas Corrientes</p>
              <p className="text-xs text-neutral-500">Saldos y WhatsApp</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-violet-500 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          href="/caja"
          className="group bg-white/90 backdrop-blur border border-emerald-200 rounded-2xl p-4 flex items-center justify-between hover:border-emerald-400 hover:shadow-md transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xs">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm">Caja</p>
              <p className="text-xs text-neutral-500">Ingresos y egresos</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-emerald-500 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Alertas de stock bajo */}
      {lowStock.length > 0 && (
        <div className="relative z-10 bg-white/90 backdrop-blur rounded-2xl border border-amber-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-neutral-900">
              Productos para reponer
            </h3>
            <Link
              href="/stock"
              className="text-xs font-bold text-rose-600 hover:underline"
            >
              Ir a Stock
            </Link>
          </div>
          <div className="divide-y divide-neutral-100">
            {lowStock.slice(0, 6).map((p) => (
              <div
                key={p.id}
                className="py-2.5 flex items-center justify-between text-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    {p.code && (
                      <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-700">
                        {p.code}
                      </span>
                    )}
                    <p className="font-medium text-neutral-900">{p.name}</p>
                  </div>
                  <p className="text-xs text-neutral-500">
                    {[p.category, p.size, p.color].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                    p.stock === 0
                      ? "bg-rose-100 text-rose-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {p.stock === 0 ? "Sin stock (0)" : `Quedan ${p.stock}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
