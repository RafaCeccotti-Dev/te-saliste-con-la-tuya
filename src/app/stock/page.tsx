"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  PackagePlus,
  Pencil,
  Power,
  X,
  RotateCcw,
} from "lucide-react";
import {
  adjustProductStock,
  createProduct,
  getProducts,
  toggleProductActive,
  updateProduct,
} from "@/services/products";
import { isSupabaseConfigured } from "@/lib/supabase";
import { formatCurrency } from "@/lib/format";
import { PRODUCT_CATEGORIES, type Product } from "@/types";

export default function StockPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Todas");
  const [showInactive, setShowInactive] = useState(false);

  // Modal crear / editar
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({
    code: "",
    name: "",
    category: "Remeras",
    size: "",
    color: "",
    price: "",
    cost_price: "",
    stock: "0",
    min_stock: "2",
  });
  const [saving, setSaving] = useState(false);

  // Modal reponer stock
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState("1");

  const load = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getProducts(true);
      setProducts(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error cargando stock");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!showInactive && !p.active) return false;
      if (categoryFilter !== "Todas" && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        (p.code || "").toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.size || "").toLowerCase().includes(q) ||
        (p.color || "").toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, showInactive]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      code: "",
      name: "",
      category: "Remeras",
      size: "",
      color: "",
      price: "",
      cost_price: "",
      stock: "1",
      min_stock: "2",
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      code: p.code || "",
      name: p.name,
      category: p.category,
      size: p.size || "",
      color: p.color || "",
      price: String(p.price),
      cost_price: String(p.cost_price ?? 0),
      stock: String(p.stock),
      min_stock: String(p.min_stock),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase() || undefined,
        name: form.name.trim(),
        category: form.category,
        size: form.size.trim() || undefined,
        color: form.color.trim() || undefined,
        price: Number(form.price) || 0,
        cost_price: Number(form.cost_price) || 0,
        stock: Math.max(0, Number(form.stock) || 0),
        min_stock: Math.max(0, Number(form.min_stock) || 0),
      };
      if (editing) {
        await updateProduct(editing.id, {
          ...payload,
          code: payload.code ?? null,
          size: payload.size ?? null,
          color: payload.color ?? null,
        });
      } else {
        await createProduct(payload);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error guardando producto");
    } finally {
      setSaving(false);
    }
  };

  const handleRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockProduct) return;
    const qty = Number(restockQty);
    if (!Number.isFinite(qty) || qty <= 0) return;
    setSaving(true);
    try {
      await adjustProductStock(restockProduct.id, qty);
      setRestockProduct(null);
      setRestockQty("1");
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error reponiendo stock");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p: Product) => {
    const action = p.active ? "dar de baja" : "reactivar";
    if (!confirm(`¿Seguro que querés ${action} "${p.name}"?`)) return;
    try {
      await toggleProductActive(p.id, !p.active);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error actualizando estado");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
            Stock y Productos
          </h2>
          <p className="text-sm text-zinc-500">
            Cargá prendas, reponé stock cuando llega a 0 o dá de baja productos.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 bg-zinc-950 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-zinc-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nuevo producto
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por código, nombre, talle, color..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-zinc-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
        >
          <option value="Todas">Todas las categorías</option>
          {PRODUCT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 px-2 select-none cursor-pointer">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
            className="rounded border-zinc-300"
          />
          Ver dados de baja
        </label>
      </div>

      {/* Lista de productos */}
      {loading ? (
        <div className="text-center py-12 text-sm text-zinc-500">
          Cargando productos...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-zinc-300 p-10 text-center">
          <p className="text-zinc-600 font-medium">No hay productos para mostrar</p>
          <p className="text-xs text-zinc-400 mt-1">
            Tocá &ldquo;Nuevo producto&rdquo; para cargar tu primer artículo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className={`bg-white rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                !p.active
                  ? "border-zinc-200 opacity-60 bg-zinc-50"
                  : p.stock === 0
                  ? "border-rose-200"
                  : "border-zinc-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {p.code && (
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800">
                        {p.code}
                      </span>
                    )}
                    <h3 className="font-semibold text-zinc-950">{p.name}</h3>
                    {!p.active && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-200 text-zinc-700">
                        Baja
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {[p.category, p.size && `Talle ${p.size}`, p.color]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-zinc-950">
                    {formatCurrency(p.price)}
                  </p>
                  {p.cost_price > 0 && (
                    <p className="text-[11px] text-zinc-400">
                      Costo: {formatCurrency(p.cost_price)}
                    </p>
                  )}
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                      p.stock === 0
                        ? "bg-rose-100 text-rose-700"
                        : p.stock <= p.min_stock
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    Stock: {p.stock}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
                {p.active && (
                  <button
                    onClick={() => {
                      setRestockProduct(p);
                      setRestockQty("1");
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 bg-amber-400/20 hover:bg-amber-400/35 text-amber-950 font-semibold text-xs py-2 px-3 rounded-xl transition-colors"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    Reponer
                  </button>
                )}
                <button
                  onClick={() => openEdit(p)}
                  className="inline-flex items-center justify-center gap-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-medium text-xs py-2 px-3 rounded-xl transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar
                </button>
                <button
                  onClick={() => handleToggleActive(p)}
                  className={`inline-flex items-center justify-center gap-1.5 font-medium text-xs py-2 px-3 rounded-xl transition-colors ${
                    p.active
                      ? "bg-rose-50 hover:bg-rose-100 text-rose-700"
                      : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {p.active ? (
                    <>
                      <Power className="w-3.5 h-3.5" />
                      Baja
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reactivar
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear / Editar */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 shadow-xl max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">
                {editing ? "Editar producto" : "Nuevo producto"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Código
                  </label>
                  <input
                    value={form.code}
                    onChange={(e) =>
                      setForm({ ...form, code: e.target.value.toUpperCase() })
                    }
                    placeholder="Ej: GN01"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm font-mono uppercase"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Nombre del producto *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ej: Gorra Nike Negra"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Categoría
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm bg-white"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Precio de costo ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.cost_price}
                    onChange={(e) =>
                      setForm({ ...form, cost_price: e.target.value })
                    }
                    placeholder="8000"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Precio de venta ($) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="15000"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Talle (opcional)
                  </label>
                  <input
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                    placeholder="S, M, L, Único..."
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Color (opcional)
                  </label>
                  <input
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    placeholder="Negro, Blanco..."
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Stock actual
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Alerta stock bajo
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.min_stock}
                    onChange={(e) =>
                      setForm({ ...form, min_stock: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-zinc-950 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50"
              >
                {saving
                  ? "Guardando..."
                  : editing
                  ? "Guardar cambios"
                  : "Agregar al stock"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Reponer Stock */}
      {restockProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold">Reponer stock</h3>
              <button
                onClick={() => setRestockProduct(null)}
                className="p-1.5 rounded-lg hover:bg-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-zinc-600 mb-4">
              <span className="font-semibold text-zinc-950">
                {restockProduct.name}
              </span>{" "}
              (actual: {restockProduct.stock})
            </p>
            <form onSubmit={handleRestock} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  ¿Cuántas unidades ingresaron?
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 text-base font-semibold"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-amber-400 text-zinc-950 py-2.5 rounded-xl text-sm font-bold hover:bg-amber-300 disabled:opacity-50"
              >
                {saving
                  ? "Sumando..."
                  : `Sumar +${Number(restockQty) || 0} al stock`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
