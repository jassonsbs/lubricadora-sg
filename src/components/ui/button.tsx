import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({ variant = "primary", className = "", ...props }: Props) {
  const base =
    "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-opacity disabled:opacity-50";
  const styles = {
    primary: "bg-primary text-primary-foreground hover:opacity-90",
    secondary: "border border-slate-200/90 bg-white text-brand-ink shadow-sm hover:border-slate-300",
    ghost: "text-brand-ink hover:bg-slate-50",
  };
  return <button type="button" className={`${base} ${styles[variant]} ${className}`} {...props} />;
}
