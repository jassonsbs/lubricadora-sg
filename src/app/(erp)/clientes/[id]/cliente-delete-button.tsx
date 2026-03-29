"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";

import { ConfirmDeleteCustomerModal } from "../confirm-delete-customer-modal";

export function ClienteDeleteButton({
  customerId,
  customerName,
}: {
  customerId: number;
  customerName?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex w-full flex-col items-stretch gap-1 sm:w-auto sm:items-end">
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Eliminar este cliente"
        className={
          "group inline-flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl " +
          "border border-slate-200/90 bg-white px-4 text-sm font-semibold text-rose-700 shadow-sm outline-none " +
          "transition-all duration-150 ease-out " +
          "hover:border-rose-300/90 hover:bg-rose-50 hover:text-rose-800 hover:shadow-md " +
          "active:scale-[0.99] active:bg-rose-100/70 " +
          "focus-visible:ring-2 focus-visible:ring-rose-400/35 focus-visible:ring-offset-2 " +
          "sm:w-auto"
        }
      >
        <Trash2
          className="h-4 w-4 shrink-0 transition-transform duration-150 ease-out group-hover:scale-110"
          strokeWidth={1.75}
          aria-hidden
        />
        Eliminar
      </button>

      <ConfirmDeleteCustomerModal
        open={open}
        onClose={() => setOpen(false)}
        customerId={customerId}
        customerName={customerName}
        onDeleted={() => {
          startTransition(() => {
            router.push("/clientes");
          });
        }}
      />
    </div>
  );
}
