"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import {
  createCashMovement,
  deleteCashMovement,
  getCashMovements,
} from "@/services/cash";
import { isSupabaseConfigured } from "@/lib/supabase";
import { formatCurrency, formatDateTime } from "@/lib/format";
import {
  CASH_EXPENSE_CATEGORIES,
  CASH_INCOME_CATEGORIES,
  type CashMovement,
} from "@/types";

type PeriodFilter = "hoy" | "semana" | "mes" | "todo";

export default function CajaPage() {
  const [movements, setMovements] = useState<CashMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<PeriodFilter>("mes");

  const [modalType, setModalType] = useState<"ingreso" | "egreso" | null>(null);
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("efectivo");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getCashMovements(300);
      setMovements(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (period === "todo") return movements;
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    return movements.filter((m) => {
      const d = new Date(m.created_at);
      if (period === "hoy") return d >= startOfToday;
      if (period === "semana") {
        const weekAgo = new Date(startOfToday);
        weekAgo.setDate(weekAgo.getDate() - 7);
        return d >= weekAgo;
      }
      if (period === "mes") {
        return (
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      }
      return true;
    });
  }, [movements, period]);

  const totalIngresos = filtered
    .filter((m) => m.type === "ingreso")
    .reduce((acc, m) => acc + m.amount, 0);

  const totalEgresos = filtered
    .filter((m) => m.type === "egreso")
    .reduce((acc, m) => acc + m.amount, 0);

  const balance = totalIngresos - totalEgresos;

  const openModal = (type: "ingreso" | "egreso") => {
    setModalType(type);
    setCategory(
      type === "ingreso"
        ? CASH_INCOME_CATEGORIES[0]
        : CASH_EXPENSE_CATEGORIES[0]
    );
    setAmount("");
    setPaymentMethod("efectivo");
    setDescription("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalType) return;
    const val = Number(amount);
    if (!Number.isFinite(val) || val <= 0) return;

    setSaving(true);
    try {
      await createCashMovement({
        type: modalType,
        category,
        amount: val,
        payment_method: paymentMethod,
        description,
      });
      setModalType(null);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error guardando movimiento");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: CashMovement) => {
    if (!confirm("¿Eliminar este movimiento de caja?")) return;
    try {
      await deleteCashMovement(m.id);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error eliminando movimiento");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-neutral-950">
            Caja · Ingresos y Egresos
          </h2>
          <p className="text-sm text-neutral-500">
            Las ventas cobradas y pagos de fiado se suman solos. Registrá acá tus gastos.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2">
          <button
            onClick={() => openModal("ingreso")}
            className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors"
          >
            <ArrowDownCircle className="w-4 h-4" />
            Ingreso
          </button>
          <button
            onClick={() => openModal("egreso")}
            className="inline-flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors"
          >
            <ArrowUpCircle className="w-4 h-4" />
            Egreso / Gasto
          </button>
        </div>
      </div>

      {/* Filtro de período */}
      <div className="flex gap-1.5 bg-white p-1.5 rounded-xl border border-neutral-200 w-full sm:w-fit">
        {(
          [
            ["hoy", "Hoy"],
            ["semana", "7 días"],
            ["mes", "Este mes"],
            ["todo", "Todo"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setPeriod(key)}
            className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              period === key
                ? "bg-neutral-950 text-white"
                : "text-neutral-600 hover:bg-neutral-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tarjetas de resumen */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Ingresos
          </p>
          <p className="text-2xl font-bold text-emerald-600 mt-1.5">
            {loading ? "..." : formatCurrency(totalIngresos)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Egresos
          </p>
          <p className="text-2xl font-bold text-rose-600 mt-1.5">
            {loading ? "..." : formatCurrency(totalEgresos)}
          </p>
        </div>
        <div className="bg-neutral-950 text-white rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Balance en caja
            </p>
            <Wallet className="w-4 h-4 text-neutral-400" />
          </div>
          <p
            className={`text-2xl font-bold mt-1.5 ${
              balance < 0 ? "text-rose-400" : "text-white"
            }`}
          >
            {loading ? "..." : formatCurrency(balance)}
          </p>
        </div>
      </div>

      {/* Movimientos */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5">
        <h3 className="font-bold text-neutral-950 mb-3">Movimientos</h3>
        {loading ? (
          <p className="text-sm text-neutral-500 py-8 text-center">
            Cargando movimientos...
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-neutral-400 py-8 text-center">
            No hay movimientos en este período.
          </p>
        ) : (
          <div className="divide-y divide-neutral-100">
            {filtered.map((m) => (
              <div
                key={m.id}
                className="py-3 flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-neutral-950 truncate">
                    {m.category}
                    {m.description ? ` · ${m.description}` : ""}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {formatDateTime(m.created_at)} · {m.payment_method}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`font-bold ${
                      m.type === "ingreso"
                        ? "text-emerald-600"
                        : "text-rose-600"
                    }`}
                  >
                    {m.type === "ingreso" ? "+" : "-"}
                    {formatCurrency(m.amount)}
                  </span>
                  <button
                    onClick={() => handleDelete(m)}
                    title="Eliminar"
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Nuevo Ingreso / Egreso */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">
                {modalType === "ingreso" ? "Registrar ingreso" : "Registrar egreso / gasto"}
              </h3>
              <button
                onClick={() => setModalType(null)}
                className="p-1.5 rounded-lg hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  Categoría
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm bg-white"
                >
                  {(modalType === "ingreso"
                    ? CASH_INCOME_CATEGORIES
                    : CASH_EXPENSE_CATEGORIES
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Monto ($) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="25000"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Medio
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm bg-white"
                  >
                    <option value="efectivo">Efectivo</option>
                    <option value="transferencia">Transferencia</option>
                    <option value="tarjeta">Tarjeta</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  Detalle (opcional)
                </label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ej: Compra de remeras en Flores"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className={`w-full py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50 ${
                  modalType === "ingreso"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {saving
                  ? "Guardando..."
                  : modalType === "ingreso"
                  ? "Guardar ingreso"
                  : "Guardar egreso"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
