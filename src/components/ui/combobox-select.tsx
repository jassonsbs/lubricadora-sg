"use client";

import { ChevronDown } from "lucide-react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export type ComboOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type Props = {
  options: ComboOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  emptyMessage?: string;
  menuPlacement?: "down" | "up" | "auto";
};

function normalize(s: string) {
  return s.trim().toLowerCase();
}

export function ComboboxSelect({
  options,
  value,
  onChange,
  placeholder = "Selecciona…",
  disabled = false,
  ariaLabel,
  emptyMessage = "Sin opciones",
  menuPlacement = "down",
}: Props) {
  const id = useId();
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
  /** Evita que `onFocus` del input vuelva a abrir el listbox justo después de `close()`. */
  const suppressOpenOnFocusRef = useRef(false);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [resolvedPlacement, setResolvedPlacement] = useState<"down" | "up">(
    menuPlacement === "up" ? "up" : "down",
  );

  const query = value;

  const filteredOptions = useMemo(() => {
    const q = normalize(query);
    if (!q) return options.filter((o) => !o.disabled);
    return options
      .filter((o) => !o.disabled)
      .filter((o) => normalize(o.label).includes(q));
  }, [options, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [filteredOptions.length, open]);

  const close = () => {
    setOpen(false);
    suppressOpenOnFocusRef.current = true;
    buttonRef.current?.focus?.();
    inputRef.current?.focus();
    queueMicrotask(() => {
      suppressOpenOnFocusRef.current = false;
    });
  };

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const el = e.target as Node;
      if (menuRef.current?.contains(el)) return;
      if (buttonRef.current?.contains(el)) return;
      close();
    };

    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[activeIndex]?.focus?.();
    optionRefs.current[activeIndex]?.scrollIntoView?.({ block: "nearest" });
  }, [open, activeIndex]);

  const moveActive = (delta: number) => {
    if (!filteredOptions.length) return;
    const len = filteredOptions.length;
    let next = activeIndex;
    for (let i = 0; i < len; i++) {
      next = (next + delta + len) % len;
      setActiveIndex(next);
      return;
    }
  };

  const selectAt = (idx: number) => {
    const opt = filteredOptions[idx];
    if (!opt || opt.disabled) return;
    onChange(opt.value);
    close();
  };

  const onInputKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (!open) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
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
    if (e.key === "Enter") {
      e.preventDefault();
      // Si hay una opción activa, selecciona; si no, conserva el texto libre.
      if (filteredOptions[activeIndex]) {
        selectAt(activeIndex);
      } else {
        close();
      }
      return;
    }
  };

  const openAndFocusInput = () => {
    if (menuPlacement === "auto") {
      const rect = buttonRef.current?.getBoundingClientRect();
      const estimatedMenuHeight = Math.min(256, Math.max(160, filteredOptions.length * 36)); // px
      if (rect) {
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setResolvedPlacement(spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow ? "up" : "down");
      } else {
        setResolvedPlacement("down");
      }
    } else {
      setResolvedPlacement(menuPlacement);
    }
    setOpen(true);
    inputRef.current?.focus();
  };

  const toggleOpen = () => {
    if (disabled) return;
    const nextOpen = !open;
    if (nextOpen) {
      openAndFocusInput();
    }
    setOpen(nextOpen);
  };

  return (
    <div className="relative w-full">
      <div
        ref={buttonRef}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-label={ariaLabel}
        className={[
          "flex h-10 w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 shadow-sm",
          "transition-shadow hover:border-slate-300 focus-within:border-slate-300 focus-within:ring-2 focus-within:ring-primary/20",
          disabled ? "cursor-not-allowed opacity-60" : "",
        ].join(" ")}
        onMouseDown={(e) => {
          if (disabled) return;
          if (e.target === inputRef.current) return;
          e.preventDefault();
          openAndFocusInput();
        }}
      >
        <input
          ref={inputRef}
          value={value}
          disabled={disabled}
          onChange={(e) => {
            onChange(e.target.value);
            if (menuPlacement === "auto") {
              const rect = buttonRef.current?.getBoundingClientRect();
              const estimatedMenuHeight = Math.min(256, Math.max(160, filteredOptions.length * 36)); // px
              if (rect) {
                const spaceBelow = window.innerHeight - rect.bottom;
                const spaceAbove = rect.top;
                setResolvedPlacement(spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow ? "up" : "down");
              } else {
                setResolvedPlacement("down");
              }
            } else {
              setResolvedPlacement(menuPlacement);
            }
            setOpen(true);
          }}
          placeholder={placeholder}
          onFocus={() => {
            if (disabled) return;
            if (suppressOpenOnFocusRef.current) return;
            if (menuPlacement === "auto") {
              const rect = buttonRef.current?.getBoundingClientRect();
              const estimatedMenuHeight = Math.min(256, Math.max(160, filteredOptions.length * 36)); // px
              if (rect) {
                const spaceBelow = window.innerHeight - rect.bottom;
                const spaceAbove = rect.top;
                setResolvedPlacement(spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow ? "up" : "down");
              } else {
                setResolvedPlacement("down");
              }
            } else {
              setResolvedPlacement(menuPlacement);
            }
            setOpen(true);
          }}
          onKeyDown={onInputKeyDown}
          className="w-full bg-transparent pr-2 text-sm text-brand-inkStrong outline-none"
        />
        <ChevronDown
          size={18}
          className={open ? "text-brand-ink transform rotate-180 transition-transform" : "text-brand-ink transition-transform"}
          aria-hidden
        />
      </div>

      {open ? (
        <div
          ref={menuRef}
          id={`${id}-listbox`}
          role="listbox"
          tabIndex={-1}
          className={[
            "absolute left-0 z-50 w-full max-h-64 overflow-auto rounded-xl",
            resolvedPlacement === "up" ? "bottom-full mb-2" : "top-full mt-2",
            "border border-slate-200 bg-white shadow-lg",
          ].join(" ")}
          aria-label={ariaLabel}
        >
          {filteredOptions.length === 0 ? (
            <div className="px-4 py-3 text-sm text-brand-inkMuted">{emptyMessage}</div>
          ) : null}

          {filteredOptions.map((opt, idx) => {
            const active = idx === activeIndex;
            return (
              <div
                key={opt.value}
                ref={(el) => {
                  optionRefs.current[idx] = el;
                }}
                role="option"
                aria-selected={active}
                tabIndex={0}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => selectAt(idx)}
                className={[
                  "cursor-pointer select-none px-4 py-2 text-sm text-brand-inkStrong outline-none",
                  "hover:bg-[#00F2FF]/10 hover:border-l-2 hover:border-l-[#00F2FF] hover:pl-3",
                  active
                    ? "bg-[#00F2FF]/10 border-l-2 border-l-[#00F2FF] pl-3"
                    : "border-l-2 border-l-transparent pl-3",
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

