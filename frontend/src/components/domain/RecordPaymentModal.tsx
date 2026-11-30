import React, { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentsApi } from "../../api/payments";
import { useToast } from "../../context/ToastContext";
import { PaymentMethod } from "../../types/common";
import { formatAZN } from "../../utils/format";
import { Modal } from "../ui/Modal";

interface RecordPaymentModalProps {
  open: boolean;
  onClose: () => void;
  target: {
    contract_id: number;
    installment_no: number;
    amount: string;
    due_date: string;
    client_name?: string | null;
  } | null;
}

export function RecordPaymentModal({ open, onClose, target }: RecordPaymentModalProps) {
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();
  const [method, setMethod] = useState<PaymentMethod>("BANK_TRANSFER");
  const [paidDate, setPaidDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (open) {
      setMethod("BANK_TRANSFER");
      setPaidDate(new Date().toISOString().slice(0, 10));
    }
  }, [open]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!target) throw new Error("No installment selected");
      return paymentsApi.record(target.contract_id, target.installment_no, {
        method,
        paid_date: paidDate,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["contracts"] });
      if (target) qc.invalidateQueries({ queryKey: ["contract", target.contract_id] });
      qc.invalidateQueries({ queryKey: ["analytics"] });
      pushSuccess("Payment recorded", `Installment #${target?.installment_no} marked PAID.`);
      onClose();
    },
    onError: (err) => pushError("Failed to record payment", err),
  });

  if (!target) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Record Payment · Contract #${target.contract_id} (#${target.installment_no})`}
      subtitle="Paid date and payment method are recorded atomically (BR10)."
      maxWidth="md"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <div className="rounded-lg bg-slate-50 p-3 text-sm">
          {target.client_name && (
            <div className="text-slate-600">
              Client: <span className="font-medium text-slate-900">{target.client_name}</span>
            </div>
          )}
          <div className="mt-1 flex justify-between text-slate-600">
            <span>Installment #{target.installment_no}</span>
            <span className="font-bold text-slate-900 tabular-nums">{formatAZN(target.amount)}</span>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Payment Method</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="BANK_TRANSFER">BANK TRANSFER</option>
            <option value="CARD">CARD</option>
            <option value="CASH">CASH</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Paid Date</label>
          <input
            type="date"
            required
            value={paidDate}
            onChange={(e) => setPaidDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {mutation.isPending ? "Recording..." : "Record Payment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
