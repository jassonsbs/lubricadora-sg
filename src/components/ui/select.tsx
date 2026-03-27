"use client";

import { ChevronDown } from "lucide-react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type Props = {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
};

function getFirstEnabledIndex(options: SelectOption[]) {
  return options.findIndex((o) => !o.disabled);
}

function getSelectedIndex(options: SelectOption[], value: string) {
  const idx = options.findIndex((o) => o.value === value && !o.disabled);
  return idx >= 0 ? idx : getFirstEnabledIndex(options);
}

export function Select({
  options,
  value,
  onChange,
  placeholder = "Selecciona…",
  disabled = false,
  ariaLabel,
}: Props) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    getSelectedIndex(options, value),
  );

  const selectedLabel = useMemo(() => {
    const found = options.find((o) => o.value === value);
    return found?.label ?? "";
  }, [options, value]);

  const close = () => {
    setOpen(false);
    // Devuelve foco al trigger para navegación con teclado.
    buttonRef.current?.focus();
  };

  // Mantener activeIndex coherente al cambiar value/options.
  useEffect(() => {
    setActiveIndex(getSelectedIndex(options, value));
  }, [options, value]);

  // Cierre con click fuera.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const el = e.target as Node;
      if (!menuRef.current) return;
      if (menuRef.current.contains(el)) return;
      if (buttonRef.current?.contains(el)) return;
      close();
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Cierre con ESC (global mientras está abierto).
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const openMenu = () => {
    if (disabled) return;
    setOpen(true);
  };

  const selectAt = (idx: number) => {
    const opt = options[idx];
    if (!opt || opt.disabled) return;
    onChange(opt.value);
    close();
  };

  const moveActive = (delta: number) => {
    if (!options.length) return;
    let next = activeIndex;
    const len = options.length;
    for (let i = 0; i < len; i++) {
      next = (next + delta + len) % len;
      const opt = options[next];
      if (opt && !opt.disabled) {
        setActiveIndex(next);
        optionRefs.current[next]?.scrollIntoView({ block: "nearest" });
        return;
      }
    }
  };

  const onButtonKeyDown = (e: ReactKeyboardEvent) => {
    if (disabled) return;

    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    // Si está abierto, delega al manejo del menú con keys.
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      moveActive(e.key === "ArrowDown" ? 1 : -1);
    }
    if (e.key === "Home") {
      e.preventDefault();
      const first = getFirstEnabledIndex(options);
      if (first >= 0) setActiveIndex(first);
    }
    if (e.key === "End") {
      e.preventDefault();
      const last = [...options]
        .map((o, idx) => ({ o, idx }))
        .reverse()
        .find(({ o }) => !o.disabled)?.idx;
      if (last !== undefined) setActiveIndex(last);
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectAt(activeIndex);
    }
  };

  useEffect(() => {
    if (!open) return;
    // Enfoca el item activo cuando se abre.
    const el = optionRefs.current[activeIndex];
    el?.focus();
  }, [open, activeIndex]);

  return (
    <div className="relative w-full">
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-label={ariaLabel}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onButtonKeyDown}
        disabled={disabled}
        className={[
          "h-10 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-brand-inkStrong shadow-sm transition-shadow",
          "hover:border-slate-300 focus:border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none",
          disabled ? "cursor-not-allowed opacity-60" : "",
        ].join(" ")}
      >
        <div className="flex items-center justify-between gap-3">
          <span className={selectedLabel ? "text-brand-inkStrong" : "text-brand-inkSubtle"}>
            {selectedLabel || placeholder}
          </span>
          <ChevronDown
            size={18}
            className={open ? "text-brand-ink transform rotate-180 transition-transform" : "text-brand-ink transition-transform"}
          />
        </div>
      </button>

      {open ? (
        <div
          ref={menuRef}
          id={`${id}-listbox`}
          role="listbox"
          tabIndex={-1}
          className={[
            "absolute left-0 top-full z-50 mt-2 w-full max-h-64 overflow-auto rounded-xl",
            "border border-slate-200 bg-white shadow-lg",
          ].join(" ")}
          aria-label={ariaLabel}
        >
          {options.length === 0 ? (
            <div className="px-4 py-3 text-sm text-brand-inkMuted">Sin opciones</div>
          ) : null}

          {options.map((opt, idx) => {
            const selected = opt.value === value;
            const active = idx === activeIndex;
            return (
              <div
                key={opt.value}
                ref={(el) => {
                  optionRefs.current[idx] = el;
                }}
                role="option"
                aria-selected={selected}
                tabIndex={0}
                aria-disabled={opt.disabled || undefined}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => selectAt(idx)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    close();
                    return;
                  }
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    moveActive(1);
                    return;
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    moveActive(-1);
                    return;
                  }
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectAt(activeIndex);
                  }
                }}
                className={[
                  "cursor-pointer select-none px-4 py-2 text-sm text-brand-inkStrong outline-none",
                  "hover:bg-[#00F2FF]/10 hover:border-l-2 hover:border-l-[#00F2FF] hover:pl-3",
                  active ? "bg-[#00F2FF]/10 border-l-2 border-l-[#00F2FF] pl-3" : "border-l-2 border-l-transparent pl-3",
                  opt.disabled ? "cursor-not-allowed opacity-50 hover:bg-transparent hover:border-l-transparent" : "",
                ].join(" ")}
              >
                {opt.label}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

