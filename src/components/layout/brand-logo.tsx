import Link from "next/link";
import { Sparkles } from "lucide-react";

export function BrandLogo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple to-brand-blue text-white shadow-md shadow-purple-600/20">
        <Sparkles className="h-5 w-5" />
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`text-base font-bold tracking-tight ${
            dark ? "text-white" : "text-navy-900"
          }`}
        >
          MarketMate <span className="text-brand-purple">AI</span>
        </span>
        <span
          className={`text-[10px] font-medium uppercase tracking-widest ${
            dark ? "text-slate-400" : "text-slate-500"
          }`}
        >
          Growth Auditor
        </span>
      </div>
    </Link>
  );
}
