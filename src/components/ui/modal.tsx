"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useId } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

import { Button } from "./button";

export function Modal({
  open,
  title,
  children,
  onClose,
  footer,
  maxWidthClassName = "max-w-3xl",
  variant = "default",
  showCloseButton,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  /** Ancho máximo del panel (p. ej. `max-w-md` para confirmaciones cortas). */
  maxWidthClassName?: string;
  /**
   * `confirm`: patrón tipo diálogo de comercio (título + cuerpo, barra de acciones con fondo suave).
   * `default`: cabecera con borde inferior y botón cerrar.
   */
  variant?: "default" | "confirm";
  /** Por defecto: visible salvo en `variant="confirm"` (se cierra con Cancelar / overlay). */
  showCloseButton?: boolean;
}) {
  const closeVisible = showCloseButton ?? variant !== "confirm";
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[280] flex items-center justify-center">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onMouseDown={onClose}
        aria-hidden
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-lg ${maxWidthClassName}`}
      >
        {variant === "confirm" ? (
          <>
            <div className="px-6 pt-6">
              <h2
                id={titleId}
                className={cn(
                  "text-lg font-semibold leading-snug tracking-tight text-brand-inkStrong",
                  closeVisible && "pr-8",
                )}
              >
                {title}
              </h2>
            </div>
            {closeVisible ? (
              <Button
                variant="ghost"
                className="absolute right-3 top-3 h-8 w-8 rounded-xl p-0 text-brand-inkMuted hover:bg-slate-50"
                onClick={onClose}
                aria-label="Cerrar modal"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            ) : null}
            <div className="max-h-[70vh] overflow-auto px-6 pb-6 pt-3">{children}</div>
            {footer ? (
              <div className="border-t border-slate-200/90 bg-brand-paper/90 px-6 py-3.5">
                {footer}
              </div>
            ) : null}
          </>
        ) : (
          <>
            <div className="flex items-start gap-4 border-b border-slate-200/90 px-5 py-4">
              <div className="min-w-0 flex-1">
                <h2 id={titleId} className="text-base font-semibold tracking-tight text-brand-inkStrong">
                  {title}
                </h2>
              </div>
              {closeVisible ? (
                <Button
                  variant="ghost"
                  className="h-8 w-8 shrink-0 rounded-xl p-0 text-brand-inkMuted hover:bg-slate-50"
                  onClick={onClose}
                  aria-label="Cerrar modal"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </Button>
              ) : null}
            </div>

            <div className="max-h-[70vh] overflow-auto px-5 py-5">{children}</div>

            {footer ? <div className="border-t border-slate-200/90 px-5 py-4">{footer}</div> : null}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

