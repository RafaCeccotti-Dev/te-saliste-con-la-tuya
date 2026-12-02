"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Phone,
  ArrowDownCircle,
  ArrowUpCircle,
  MessageCircle,
  X,
} from "lucide-react";
import {
  createClient,
  getClientMovements,
  getClients,
  registerAccountMovement,
} from "@/services/clients";
import { isSupabaseConfigured } from "@/lib/supabase";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { buildClientWhatsAppUrl } from "@/lib/whatsapp";
import type { AccountMovement, Client } from "@/types";

export default function CuentaCorrientePage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Nuevo cliente
  const [newOpen, setNewOpen] = useState(false);
  const [newForm, setNewForm] = useState({ name: "", phone: "", notes: "" });
  const [saving, setSaving] = useState(false);

  // Detalle de cliente + movimientos
  const [selected, setSelected] = useState<Client | null>(null);
  const [movements, setMovements] = useState<AccountMovement[]>([]);
  const [movLoading, setMovLoading] = useState(false);
  const [movType, setMovType] = useState<"pago" | "cargo">("pago");
  const [movAmount, setMovAmount] = useState("");
  const [movDesc, setMovDesc] = useState("");

  const load = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getClients();
      setClients(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error cargando clientes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openClient = async (client: Client) => {
    setSelected(client);
    setMovType("pago");
    setMovAmount("");
    setMovDesc("");
    setMovLoading(true);
    try {
      const list = await getClientMovements(client.id);
      setMovements(list);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error cargando movimientos");
    } finally {
      setMovLoading(false);
    }
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.name.trim()) return;
    setSaving(true);
    try {
      await createClient(newForm);
      setNewOpen(false);
      setNewForm({ name: "", phone: "", notes: "" });
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error creando cliente");
    } finally {
      setSaving(false);
    }
  };

  const handleMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const amount = Number(movAmount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    setSaving(true);
    try {
      const { newBalance } = await registerAccountMovement({
        clientId: selected.id,
        type: movType,
        amount,
        description: movDesc,
      });
      setSelected({ ...selected, balance: newBalance });
      setMovAmount("");
      setMovDesc("");
      const [list] = await Promise.all([
        getClientMovements(selected.id),
        load(),
      ]);
      setMovements(list);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error registrando movimiento");
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q)
    );
  }, [clients, search]);

  const totalDebt = clients.reduce((acc, c) => acc + c.balance, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
            Cuenta Corriente (Fiado)
          </h2>
          <p className="text-sm text-zinc-500">
            Total a cobrar:{" "}
            <span className="font-bold text-rose-600">
              {formatCurrency(totalDebt)}
            </span>
          </p>
        </div>
        <button
          onClick={() => setNewOpen(true)}
          className="inline-flex items-center justify-center gap-2 bg-zinc-950 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-zinc-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nuevo cliente
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Buscar cliente por nombre o teléfono..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
        />
      </div>

      {loading ? (
        <p className="text-center py-12 text-sm text-zinc-500">
          Cargando clientes...
        </p>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-zinc-300 p-10 text-center">
          <p className="text-zinc-600 font-medium">No hay clientes cargados</p>
          <p className="text-xs text-zinc-400 mt-1">
            Agregá clientes para llevar el control de cuentas corrientes y pagos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((c) => (
            <button
              key={c.id}
              onClick={() => openClient(c)}
              className="text-left bg-white rounded-2xl border border-zinc-200 p-4 hover:border-zinc-900 transition-colors flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-semibold text-zinc-950 truncate">{c.name}</p>
                {c.phone && (
                  <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3" />
                    {c.phone}
                  </p>
                )}
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
                  Saldo
                </p>
                <p
                  className={`text-lg font-bold ${
                    c.balance > 0 ? "text-rose-600" : "text-emerald-600"
                  }`}
                >
                  {formatCurrency(c.balance)}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Modal Nuevo Cliente */}
      {newOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Nuevo cliente</h3>
              <button
                onClick={() => setNewOpen(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateClient} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Nombre y apellido *
                </label>
                <input
                  required
                  value={newForm.name}
                  onChange={(e) =>
                    setNewForm({ ...newForm, name: e.target.value })
                  }
                  placeholder="Ej: María López"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Teléfono / WhatsApp (opcional)
                </label>
                <input
                  value={newForm.phone}
                  onChange={(e) =>
                    setNewForm({ ...newForm, phone: e.target.value })
                  }
                  placeholder="Ej: 3491..."
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Notas (opcional)
                </label>
                <input
                  value={newForm.notes}
                  onChange={(e) =>
                    setNewForm({ ...newForm, notes: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-zinc-950 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50"
              >
                {saving ? "Guardando..." : "Guardar cliente"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detalle de Cuenta Corriente */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl p-5 shadow-xl max-h-[90dvh] flex flex-col">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-100">
              <div>
                <h3 className="text-lg font-bold text-zinc-950">
                  {selected.name}
                </h3>
                <p className="text-sm text-zinc-500">
                  Saldo actual:{" "}
                  <span
                    className={`font-bold ${
                      selected.balance > 0 ? "text-rose-600" : "text-emerald-600"
                    }`}
                  >
                    {formatCurrency(selected.balance)}
                  </span>
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Enviar ficha por WhatsApp */}
            <div className="pt-3">
              <a
                href={buildClientWhatsAppUrl(selected, movements)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-semibold text-xs py-2.5 px-4 rounded-xl transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Enviar ficha por WhatsApp
              </a>
            </div>

            {/* Registrar pago o cargo */}
            <form
              onSubmit={handleMovement}
              className="py-4 border-b border-zinc-100 space-y-3"
            >
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMovType("pago")}
                  className={`py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border ${
                    movType === "pago"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-zinc-700 border-zinc-200"
                  }`}
                >
                  <ArrowDownCircle className="w-4 h-4" />
                  Registrar pago
                </button>
                <button
                  type="button"
                  onClick={() => setMovType("cargo")}
                  className={`py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border ${
                    movType === "cargo"
                      ? "bg-rose-600 text-white border-rose-600"
                      : "bg-white text-zinc-700 border-zinc-200"
                  }`}
                >
                  <ArrowUpCircle className="w-4 h-4" />
                  Agregar deuda
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={movAmount}
                  onChange={(e) => setMovAmount(e.target.value)}
                  placeholder="Monto ($)"
                  className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                />
                <input
                  value={movDesc}
                  onChange={(e) => setMovDesc(e.target.value)}
                  placeholder="Detalle (ej: Transferencia)"
                  className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-zinc-950 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50"
              >
                {saving
                  ? "Guardando..."
                  : movType === "pago"
                  ? "Confirmar pago"
                  : "Confirmar cargo"}
              </button>
            </form>

            {/* Historial */}
            <div className="flex-1 overflow-y-auto pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Historial de movimientos
              </p>
              {movLoading ? (
                <p className="text-sm text-zinc-500 py-4 text-center">
                  Cargando...
                </p>
              ) : movements.length === 0 ? (
                <p className="text-sm text-zinc-400 py-4 text-center">
                  Sin movimientos registrados.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {movements.map((m) => (
                    <div
                      key={m.id}
                      className="py-2.5 flex items-center justify-between text-sm"
                    >
                      <div>
                        <p className="font-medium text-zinc-900">
                          {m.description ||
                            (m.type === "pago" ? "Pago" : "Cargo")}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {formatDateTime(m.created_at)}
                        </p>
                      </div>
                      <span
                        className={`font-bold ${
                          m.type === "pago"
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {m.type === "pago" ? "-" : "+"}
                        {formatCurrency(m.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
