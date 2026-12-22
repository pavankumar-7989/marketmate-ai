import { BrandLogo } from "@/components/layout/brand-logo";
import { ShieldCheck } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-navy-950 hero-grid-bg p-10 text-white lg:flex">
        <BrandLogo dark />
        <div className="max-w-md space-y-4">
          <h2 className="text-3xl font-bold leading-tight">
            Turn complex website issues into simple daily growth actions.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            MarketMate AI audits real SEO signals and Google PageSpeed data—then explains every fix clearly in English and Telugu.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          Protected with Supabase Auth &amp; Row-Level Security
        </div>
      </div>
      <div className="flex flex-col items-center justify-center bg-slate-50 px-4 py-12 sm:px-6">
        <div className="mb-8 lg:hidden">
          <BrandLogo />
        </div>
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
