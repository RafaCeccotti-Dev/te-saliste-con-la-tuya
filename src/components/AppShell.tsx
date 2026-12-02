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
  { href: "/", label: "Inicio", icon: Home },
  { href: "/ventas", label: "Ventas", icon: ShoppingBag },
  { href: "/stock", label: "Stock", icon: Package },
  { href: "/cuenta-corriente", label: "Fiado", icon: Users },
  { href: "/caja", label: "Caja", icon: Wallet },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh bg-[#f7f6f3] text-neutral-950 flex flex-col md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white text-neutral-950 border-r border-neutral-200">
        <div className="px-5 py-5 border-b border-neutral-200 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Te Saliste con la Tuya"
            className="w-12 h-12 rounded-xl object-contain border border-neutral-200 bg-white p-1 shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-sm font-black tracking-tight text-neutral-950 leading-tight uppercase">
              Te Saliste con la Tuya
            </h1>
            <p className="text-[11px] text-neutral-500 italic">clothing store</p>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-neutral-950 text-white font-semibold"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="px-5 py-4 border-t border-neutral-200 text-[11px] text-neutral-400">
          Stock · Ventas · Fiado · Caja
        </div>
      </aside>

      {/* Topbar Mobile */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-neutral-200 px-3.5 py-2.5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Te Saliste con la Tuya"
            className="w-9 h-9 rounded-lg object-contain border border-neutral-200 bg-white p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-black tracking-tight text-neutral-950 uppercase truncate leading-tight">
              Te Saliste con la Tuya
            </p>
            <p className="text-[10px] text-neutral-500 italic leading-tight">
              clothing store
            </p>
          </div>
        </Link>
        <Link
          href="/ventas"
          className="bg-neutral-950 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shrink-0"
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
                  <code className="font-mono bg-amber-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en Vercel o{" "}
                  <code className="font-mono bg-amber-100 px-1 rounded">.env.local</code>.
                </p>
              </div>
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Bottom Navigation Mobile (iPhone PWA) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-neutral-200 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-5 gap-0.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-medium transition-colors ${
                  active
                    ? "text-white bg-neutral-950 font-semibold"
                    : "text-neutral-500"
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
