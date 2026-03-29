"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { deleteCustomerById } from "@/services/cliente.service";

const DESTRUCTIVE_PRIMARY =
  "inline-flex h-9 w-full min-w-[7.5rem] shrink-0 cursor-pointer items-center justify-center rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-700 hover:shadow-md active:bg-rose-800 disabled:pointer-events-none disabled:opacity-50 sm:w-auto";

export function ConfirmDeleteCustomerModal({
  open,
  onClose,
  customerId,
  customerName,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  customerId: number;
  customerName?: string;
  onDeleted?: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) setError(null);
  }, [open]);

  function close() {
    if (pending) return;
    onClose();
  }

  async function confirm() {
    setError(null);
    setPending(true);
    try {
      const res = await deleteCustomerById(customerId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onClose();
      onDeleted?.();
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Eliminar cliente"
      variant="confirm"
      maxWidthClassName="max-w-[26rem]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          <Button
            variant="secondary"
            className="h-9 w-full border-slate-300/90 bg-white text-sm font-medium text-brand-inkStrong shadow-none hover:border-slate-400/90 hover:bg-slate-100/80 sm:h-9 sm:w-auto"
            onClick={close}
            disabled={pending}
          >
            Cancelar
          </Button>
          <button type="button" className={DESTRUCTIVE_PRIMARY} disabled={pending} onClick={() => void confirm()}>
            {pending ? "Eliminando…" : "Eliminar"}
          </button>
        </div>
      }
    >
      <div className="space-y-2 text-sm leading-relaxed">
        <p className="text-brand-inkStrong">
          {customerName ? (
            <>
              ¿Quieres eliminar a <span className="font-medium">«{customerName}»</span> de la base de clientes?
            </>
          ) : (
            "¿Quieres eliminar este cliente de la base?"
          )}
        </p>
        <p className="text-[13px] text-brand-inkMuted">
          Se borrarán también los vehículos y las citas vinculadas a este cliente. Esta acción no se puede deshacer.
        </p>
      </div>
      {error ? (
        <p className="mt-4 text-sm text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
    </Modal>
  );
}
