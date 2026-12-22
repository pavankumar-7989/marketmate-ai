"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Clock,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  Settings,
  Share2,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, phase: null },
  { href: "/audits/new", label: "New Audit", icon: PlusCircle, phase: null },
  { href: "/audits", label: "Audit History", icon: Clock, phase: null },
  { href: "/local-seo", label: "Google Profile", icon: MapPin, phase: "P2" },
  { href: "/social", label: "Social Audit", icon: Share2, phase: "P2" },
  { href: "/competitors", label: "Competitors", icon: Users, phase: "P2" },
  { href: "/analytics", label: "GA4 & GSC", icon: BarChart3, phase: "P3" },
  { href: "/settings", label: "Settings", icon: Settings, phase: null },
];

export function DashboardShell({
  userEmail,
  userName,
  supabaseReady,
  children,
}: {
  userEmail: string | null;
  userName: string | null;
  supabaseReady: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // ignore if supabase env isn't configured
    }
    router.push("/login");
    router.refresh();
  }

  const NavContent = () => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="px-5 py-5">
          <BrandLogo dark />
        </div>
        <nav className="mt-2 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                item.href !== "/audits" &&
                pathname.startsWith(item.href)) ||
              (item.href === "/audits" && pathname === "/audits");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-gradient-to-r from-brand-purple/90 to-brand-blue/90 text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.phase && (
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-purple-200">
                    {item.phase}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 rounded-xl bg-white/5 p-3">
          <p className="truncate text-xs font-semibold text-white">
            {userName || "Business Owner"}
          </p>
          <p className="truncate text-[11px] text-slate-400">
            {userEmail || (supabaseReady ? "Not signed in" : "Env setup pending")}
          </p>
        </div>
        <Button
          variant="outlineLight"
          size="sm"
          className="w-full justify-start"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Log out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 bg-navy-950 lg:block">
        <div className="sticky top-0 h-screen">
          <NavContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-navy-950">
            <button
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <NavContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-sm text-slate-500">
              <span>MarketMate AI Workspace</span>
              {!supabaseReady && (
                <Badge tone="warning">Configure .env.local for live DB &amp; Auth</Badge>
              )}
            </div>
          </div>
          <Button size="sm" asChild>
            <Link href="/audits/new">
              <PlusCircle className="h-4 w-4" />
              Start Audit
            </Link>
          </Button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
