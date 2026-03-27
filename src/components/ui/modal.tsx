"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useId } from "react";
import { createPortal } from "react-dom";

import { Button } from "./button";

export function Modal({
  open,
  title,
  children,
  onClose,
  footer,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
}) {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onMouseDown={onClose}
        aria-hidden
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-lg"
      >
        <div className="flex items-start gap-4 border-b border-slate-200/90 px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-base font-semibold tracking-tight text-brand-inkStrong">
              {title}
            </h2>
          </div>
          <Button
            variant="ghost"
            className="h-8 w-8 rounded-xl p-0 text-brand-inkMuted hover:bg-slate-50"
            onClick={onClose}
            aria-label="Cerrar modal"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </Button>
        </div>

        <div className="max-h-[70vh] overflow-auto px-5 py-5">{children}</div>

        {footer ? <div className="border-t border-slate-200/90 px-5 py-4">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

