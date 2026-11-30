import React, { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { offersApi } from "../../api/offers";
import { useToast } from "../../context/ToastContext";
import { AsyncSelect } from "../ui/AsyncSelect";
import { Modal } from "../ui/Modal";
import { fetchClientOptions, fetchOpenListingOptions } from "./selectFetchers";

interface OfferFormModalProps {
  open: boolean;
  onClose: () => void;
  presetListingId?: number;
  presetListingLabel?: string;
}

export function OfferFormModal({
  open,
  onClose,
  presetListingId,
  presetListingLabel,
}: OfferFormModalProps) {
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();

  const [listingId, setListingId] = useState<number | null>(presetListingId ?? null);
  const [listingLabel, setListingLabel] = useState(presetListingLabel || "");
  const [clientId, setClientId] = useState<number | null>(null);
  const [clientLabel, setClientLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [offerDate, setOfferDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!open) return;
    setListingId(presetListingId ?? null);
    setListingLabel(presetListingLabel || "");
    setClientId(null);
    setClientLabel("");
    setAmount("");
    setOfferDate(new Date().toISOString().slice(0, 10));
  }, [open, presetListingId, presetListingLabel]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!listingId || !clientId) throw new Error("Listing and Buyer are required.");
      return offersApi.create({
        listing_id: listingId,
        client_id: clientId,
        amount: Number(amount),
        offer_date: offerDate,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["offers"] });
      qc.invalidateQueries({ queryKey: ["listings"] });
      if (listingId) qc.invalidateQueries({ queryKey: ["listing", listingId] });
      pushSuccess("Offer recorded", "Listing status is now UNDER OFFER.");
      onClose();
    },
    onError: (err) => pushError("Could not submit offer", err),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Submit Sale Offer"
      subtitle="Offers are only permitted on open SALE listings and never by the property owner (BR7)."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <AsyncSelect
          label="Open SALE Listing"
          required
          disabled={Boolean(presetListingId)}
          placeholder="Search open SALE listing..."
          value={listingId}
          selectedLabel={listingLabel}
          fetcher={(q) => fetchOpenListingOptions(q, "SALE")}
          onChange={(opt) => {
            setListingId(opt?.value ?? null);
            setListingLabel(opt?.label ?? "");
            if (opt?.raw?.asking_price && !amount) setAmount(opt.raw.asking_price);
          }}
        />
        <AsyncSelect
          label="Buyer (Client)"
          required
          placeholder="Search buyer by name or FIN..."
          value={clientId}
          selectedLabel={clientLabel}
          fetcher={fetchClientOptions}
          onChange={(opt) => {
            setClientId(opt?.value ?? null);
            setClientLabel(opt?.label ?? "");
          }}
        />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Offer Amount (AZN)</label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Offer Date</label>
            <input
              type="date"
              required
              value={offerDate}
              onChange={(e) => setOfferDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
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
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {mutation.isPending ? "Submitting..." : "Submit Offer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
