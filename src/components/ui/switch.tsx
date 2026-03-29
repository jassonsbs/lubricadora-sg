"use client";

import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export type SwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: string;
};

export function Switch({ className, checked, disabled, id, onChange, label, ...rest }: SwitchProps) {
  return (
    <label
      className={cn(
        "inline-flex items-center gap-3 select-none",
        disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer",
        className,
      )}
      htmlFor={id}
    >
      <span className="relative inline-flex items-center">
        <input
          {...rest}
          id={id}
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={onChange}
        />
        <span
          aria-hidden
          className={cn(
            "h-5 w-9 rounded-full border transition-colors duration-200",
            "border-slate-200 bg-slate-100 peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-primary/25",
            "peer-checked:border-primary peer-checked:bg-primary",
            disabled ? "bg-slate-100" : "",
          )}
        />
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200",
            "peer-checked:translate-x-4",
          )}
        />
      </span>
      {label ? <span className="text-sm font-medium text-brand-ink">{label}</span> : null}
    </label>
  );
}

export type SwitchFieldProps = {
  id: string;
  checked: boolean;
  disabled?: boolean;
  onChange: SwitchProps["onChange"];
  title: string;
  description?: string;
  className?: string;
};

export function SwitchField({
  id,
  checked,
  disabled,
  onChange,
  title,
  description,
  className,
}: SwitchFieldProps) {
  return (
    <div
      className={cn(
        "flex w-full items-center justify-between gap-6 rounded-xl border border-slate-200/90 bg-slate-50/80 px-4 py-3",
        "shadow-sm transition-colors focus-within:border-slate-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/20",
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-brand-inkStrong">{title}</p>
        {description ? <p className="mt-0.5 text-xs text-brand-inkMuted">{description}</p> : null}
      </div>
      <Switch id={id} checked={checked} disabled={disabled} onChange={onChange} />
    </div>
  );
}

