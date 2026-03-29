import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({ variant = "primary", className = "", ...props }: Props) {
  const base =
    "inline-flex cursor-pointer items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 ease-out disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed";
  const styles = {
    primary:
      "bg-primary text-primary-foreground shadow-sm hover:brightness-105 hover:shadow-md active:brightness-95 active:scale-[0.99]",
    secondary:
      "border border-slate-200/90 bg-white text-brand-ink shadow-sm hover:border-slate-300 hover:bg-slate-50 active:bg-slate-100/90",
    ghost:
      "text-brand-ink hover:bg-slate-50 active:bg-slate-100/80",
  };
  return <button type="button" className={`${base} ${styles[variant]} ${className}`} {...props} />;
}
