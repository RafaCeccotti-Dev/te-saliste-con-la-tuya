"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Package,
  ShoppingBag,
  Users,
  Wallet,
  AlertTriangle,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase";

const NAV_ITEMS = [
  { href: "/", label: "Inicio", mobileLabel: "Inicio", icon: Home, accent: "from-rose-500 to-amber-500" },
  { href: "/ventas", label: "Ventas", mobileLabel: "Ventas", icon: ShoppingBag, accent: "from-fuchsia-600 to-rose-500" },
  { href: "/stock", label: "Stock", mobileLabel: "Stock", icon: Package, accent: "from-amber-500 to-orange-500" },
  { href: "/cuenta-corriente", label: "Cuentas Corrientes", mobileLabel: "Cuentas", icon: Users, accent: "from-violet-600 to-fuchsia-600" },
  { href: "/caja", label: "Caja", mobileLabel: "Caja", icon: Wallet, accent: "from-emerald-600 to-teal-500" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh bg-gradient-to-br from-rose-50/70 via-[#faf7f4] to-amber-50/60 text-neutral-950 flex flex-col md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-neutral-950 text-white border-r border-neutral-800">
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Te Saliste con la Tuya"
            className="w-12 h-12 rounded-xl object-contain bg-white p-1 shrink-0 shadow-sm"
          />
          <div className="min-w-0">
            <h1 className="text-sm font-black tracking-tight text-white leading-tight uppercase">
              Te Saliste con la Tuya
            </h1>
            <p className="text-[11px] text-rose-300 italic">clothing store</p>
          </div>
        </div>
        <nav className="flex-1 px-3 py-5 space-y-1.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon, accent }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? `bg-gradient-to-r ${accent} text-white font-semibold shadow-md`
                    : "text-neutral-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="px-5 py-4 border-t border-white/10 text-[11px] text-neutral-400">
          Stock · Ventas · Cuentas Corrientes · Caja
        </div>
      </aside>

      {/* Topbar Mobile */}
      <header className="md:hidden sticky top-0 z-30 bg-neutral-950 text-white px-3.5 py-2.5 flex items-center justify-between shadow-md">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Te Saliste con la Tuya"
            className="w-9 h-9 rounded-lg object-contain bg-white p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-black tracking-tight text-white uppercase truncate leading-tight">
              Te Saliste con la Tuya
            </p>
            <p className="text-[10px] text-rose-300 italic leading-tight">
              clothing store
            </p>
          </div>
        </Link>
        <Link
          href="/ventas"
          className="bg-gradient-to-r from-rose-500 to-amber-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 shadow-sm"
        >
          + Vender
        </Link>
      </header>

      {/* Main content */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-8">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 md:py-8">
          {!isSupabaseConfigured && (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex gap-3 items-start">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Falta conectar Supabase</p>
                <p className="text-amber-900/90 mt-0.5">
                  Configurá <code className="font-mono bg-amber-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
                  <code className="font-mono bg-amber-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en Vercel.
                </p>
              </div>
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Bottom Navigation Mobile (iPhone PWA) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-rose-100 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map(({ href, mobileLabel, icon: Icon, accent }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-medium transition-all ${
                  active
                    ? `bg-gradient-to-r ${accent} text-white font-semibold shadow-sm`
                    : "text-neutral-500"
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                {mobileLabel}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
