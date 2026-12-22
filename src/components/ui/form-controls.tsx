import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 transition focus:border-brand-purple focus:outline-none focus:ring-2 focus:ring-brand-purple/20 disabled:cursor-not-allowed disabled:opacity-60",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn("text-sm font-medium text-slate-700", className)}
    {...props}
  />
));
Label.displayName = "Label";

export const SelectField = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-navy-900 transition focus:border-brand-purple focus:outline-none focus:ring-2 focus:ring-brand-purple/20 disabled:opacity-60",
      className
    )}
    {...props}
  />
));
SelectField.displayName = "SelectField";

export function ProgressBar({
  value,
  className,
}: {
  value: number | null;
  className?: string;
}) {
  const safeVal = value === null || Number.isNaN(value) ? 0 : Math.max(0, Math.min(100, value));
  const barColor =
    value === null
      ? "bg-slate-300"
      : safeVal >= 80
        ? "bg-emerald-500"
        : safeVal >= 50
          ? "bg-amber-500"
          : "bg-rose-500";

  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-100", className)}>
      <div
        className={cn("h-full rounded-full transition-all duration-500", barColor)}
        style={{ width: value === null ? "0%" : `${safeVal}%` }}
      />
    </div>
  );
}
