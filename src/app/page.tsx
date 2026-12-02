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
  const totalFiado = clients.reduce((acc, c) => acc + c.balance, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
          Resumen del local
        </h2>
        <p className="text-sm text-zinc-500 mt-0.5">
          Estado general de ventas, stock y cuentas corrientes.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Ventas de hoy
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-zinc-950 mt-2">
            {loading ? "..." : formatCurrency(todayTotal)}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {todaySales.length} {todaySales.length === 1 ? "venta" : "ventas"} hoy
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Stock bajo / en 0
            </span>
            <AlertCircle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-zinc-950 mt-2">
            {loading ? "..." : lowStock.length}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            de {products.length} productos activos
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Total en fiado
            </span>
            <Users className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold text-zinc-950 mt-2">
            {loading ? "..." : formatCurrency(totalFiado)}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {clients.filter((c) => c.balance > 0).length} clientes con saldo
          </p>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          href="/ventas"
          className="group bg-zinc-950 text-white rounded-2xl p-5 flex items-center justify-between hover:bg-zinc-900 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-zinc-950 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold">Nueva venta</p>
              <p className="text-xs text-zinc-400">Descuenta stock y genera PDF</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          href="/stock"
          className="group bg-white border border-zinc-200 rounded-2xl p-5 flex items-center justify-between hover:border-zinc-300 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 text-zinc-900 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold">Gestionar stock</p>
              <p className="text-xs text-zinc-500">Cargar, reponer o dar de baja</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          href="/cuenta-corriente"
          className="group bg-white border border-zinc-200 rounded-2xl p-5 flex items-center justify-between hover:border-zinc-300 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 text-zinc-900 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold">Cuenta corriente</p>
              <p className="text-xs text-zinc-500">Saldos y pagos de clientes</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Alertas de stock bajo */}
      {lowStock.length > 0 && (
        <div className="bg-white rounded-2xl border border-zinc-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-zinc-900">
              Productos para reponer
            </h3>
            <Link
              href="/stock"
              className="text-xs font-semibold text-amber-600 hover:underline"
            >
              Ir a Stock
            </Link>
          </div>
          <div className="divide-y divide-zinc-100">
            {lowStock.slice(0, 6).map((p) => (
              <div
                key={p.id}
                className="py-2.5 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-medium text-zinc-900">{p.name}</p>
                  <p className="text-xs text-zinc-500">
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
