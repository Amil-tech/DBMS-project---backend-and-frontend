import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { offersApi } from "../../api/offers";
import { useToast } from "../../context/ToastContext";
import { Offer } from "../../types/offer";
import { formatAZN, formatPercent } from "../../utils/format";
import { Modal } from "../ui/Modal";

interface AcceptOfferModalProps {
  open: boolean;
  onClose: () => void;
  offer: Offer | null;
}

export function AcceptOfferModal({ open, onClose, offer }: AcceptOfferModalProps) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { pushSuccess, pushError } = useToast();

  const mutation = useMutation({
    mutationFn: () => {
      if (!offer) throw new Error("No offer selected");
      return offersApi.accept(offer.offer_id);
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["offers"] });
      qc.invalidateQueries({ queryKey: ["listings"] });
      qc.invalidateQueries({ queryKey: ["listing", res.listing_id] });
      qc.invalidateQueries({ queryKey: ["properties"] });
      qc.invalidateQueries({ queryKey: ["contracts"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["analytics"] });
      pushSuccess(
        "Sale completed atomically",
        `Contract #${res.contract_id} created and ownership transferred.`
      );
      onClose();
      navigate(`/contracts/${res.contract_id}`);
    },
    onError: (err) => pushError("Failed to accept offer", err),
  });

  if (!offer) return null;

  const amountNum = Number(offer.amount);
  const commRate = Number(offer.agent_commission_rate || 0.03);
  const estCommission = amountNum * commRate;
  const inst1 = amountNum * 0.3;
  const inst2 = amountNum - inst1;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Accept Offer #${offer.offer_id} & Complete Sale`}
      subtitle="Executes atomic transaction (FR7 / BR9): offer, contract, 30/70 schedule, close listing & transfer ownership."
      maxWidth="lg"
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs text-slate-500">Buyer</div>
              <div className="font-semibold text-slate-900">
                {offer.client_name} ({offer.client_fin})
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Agreed Sale Price</div>
              <div className="font-bold text-indigo-700 tabular-nums">{formatAZN(amountNum)}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Listing Agent</div>
              <div className="font-medium text-slate-800">
                {offer.agent_name} ({formatPercent(commRate)})
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Estimated Commission</div>
              <div className="font-semibold text-emerald-700 tabular-nums">{formatAZN(estCommission)}</div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 text-sm">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Generated Payment Schedule (30% / 70%)
          </div>
          <div className="space-y-1.5 text-slate-700">
            <div className="flex justify-between">
              <span>Installment #1 (30% due on signing)</span>
              <span className="font-semibold tabular-nums">{formatAZN(inst1)}</span>
            </div>
            <div className="flex justify-between">
              <span>Installment #2 (70% due in 30 days)</span>
              <span className="font-semibold tabular-nums">{formatAZN(inst2)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Confirming will automatically reject all other pending offers on Listing #{offer.listing_id},
            mark the listing CLOSED, and transfer property ownership to {offer.client_name}.
          </span>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            {mutation.isPending ? "Completing Sale..." : "Confirm & Complete Sale"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
