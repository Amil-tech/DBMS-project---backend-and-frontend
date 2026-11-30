import React, { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { listingsApi } from "../../api/listings";
import { useToast } from "../../context/ToastContext";
import { formatAZN } from "../../utils/format";
import { Modal } from "../ui/Modal";

interface PriceChangeModalProps {
  open: boolean;
  onClose: () => void;
  listingId: number;
  currentPrice: string;
}

export function PriceChangeModal({ open, onClose, listingId, currentPrice }: PriceChangeModalProps) {
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();
  const [newPrice, setNewPrice] = useState("");

  useEffect(() => {
    if (open) setNewPrice(currentPrice);
  }, [open, currentPrice]);

  const mutation = useMutation({
    mutationFn: () => listingsApi.updatePrice(listingId, Number(newPrice)),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["listing", listingId] });
      qc.invalidateQueries({ queryKey: ["listings"] });
      pushSuccess(
        "Asking price updated",
        res.latest_price_change
          ? `Logged price change: ${formatAZN(res.latest_price_change.old_price)} → ${formatAZN(res.latest_price_change.new_price)}`
          : undefined
      );
      onClose();
    },
    onError: (err) => pushError("Failed to update price", err),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Update Asking Price"
      subtitle="Every price change is automatically recorded in listing price history (FR4)."
      maxWidth="md"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm">
          <span className="text-slate-500">Current Asking Price: </span>
          <span className="font-semibold text-slate-900">{formatAZN(currentPrice)}</span>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">New Asking Price (AZN)</label>
          <input
            type="number"
            required
            min="1"
            step="0.01"
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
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
            type="submit"
            disabled={mutation.isPending}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {mutation.isPending ? "Updating..." : "Save Price"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
