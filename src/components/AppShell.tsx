"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Package,
  ShoppingBag,
  Users,
  AlertTriangle,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase";

const NAV_ITEMS = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/ventas", label: "Ventas", icon: ShoppingBag },
  { href: "/stock", label: "Stock", icon: Package },
  { href: "/cuenta-corriente", label: "Fiado", icon: Users },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh bg-[#faf8f5] text-zinc-900 flex flex-col md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-zinc-950 text-zinc-100 border-r border-zinc-800">
        <div className="px-6 py-6 border-b border-zinc-800/80">
          <p className="text-[11px] uppercase tracking-[0.22em] text-amber-400 font-semibold">
            Indumentaria
          </p>
          <h1 className="text-lg font-bold tracking-tight mt-0.5 text-white leading-snug">
            Te Saliste con la Tuya
          </h1>
        </div>
        <nav className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-amber-400 text-zinc-950 font-semibold"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="px-6 py-4 border-t border-zinc-800/80 text-xs text-zinc-500">
          Stock · Ventas · Cuenta Corriente
        </div>
      </aside>

      {/* Topbar Mobile */}
      <header className="md:hidden sticky top-0 z-30 bg-zinc-950 text-white px-4 py-3.5 flex items-center justify-between shadow-sm">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-amber-400 font-semibold leading-none">
            Indumentaria
          </p>
          <p className="text-base font-bold tracking-tight leading-tight mt-0.5">
            Te Saliste con la Tuya
          </p>
        </div>
        <Link
          href="/ventas"
          className="bg-amber-400 text-zinc-950 text-xs font-bold px-3 py-1.5 rounded-lg"
        >
          + Vender
        </Link>
      </header>

      {/* Main content */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 md:py-8">
          {!isSupabaseConfigured && (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex gap-3 items-start">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Falta conectar Supabase</p>
                <p className="text-amber-900/90 mt-0.5">
                  Creá el archivo <code className="font-mono bg-amber-100 px-1 rounded">.env.local</code> con{" "}
                  <code className="font-mono bg-amber-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
                  <code className="font-mono bg-amber-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, y ejecutá{" "}
                  <code className="font-mono bg-amber-100 px-1 rounded">supabase/schema.sql</code> en tu proyecto de Supabase.
                </p>
              </div>
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Bottom Navigation Mobile (iPhone PWA) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-zinc-200 px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-4 gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                  active
                    ? "text-zinc-950 bg-amber-100/80 font-semibold"
                    : "text-zinc-500"
                }`}
              >
                <Icon className={`w-5 h-5 mb-0.5 ${active ? "text-amber-600" : ""}`} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
