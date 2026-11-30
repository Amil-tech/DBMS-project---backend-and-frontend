import React, { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { contractsApi } from "../../api/contracts";
import { useToast } from "../../context/ToastContext";
import { AsyncSelect } from "../ui/AsyncSelect";
import { Modal } from "../ui/Modal";
import { fetchClientOptions, fetchOpenListingOptions } from "./selectFetchers";

interface CreateLeaseModalProps {
  open: boolean;
  onClose: () => void;
  presetListingId?: number;
  presetListingLabel?: string;
  presetMonthlyRent?: string;
}

export function CreateLeaseModal({
  open,
  onClose,
  presetListingId,
  presetListingLabel,
  presetMonthlyRent,
}: CreateLeaseModalProps) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { pushSuccess, pushError } = useToast();

  const [listingId, setListingId] = useState<number | null>(presetListingId ?? null);
  const [listingLabel, setListingLabel] = useState(presetListingLabel || "");
  const [clientId, setClientId] = useState<number | null>(null);
  const [clientLabel, setClientLabel] = useState("");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [durationMonths, setDurationMonths] = useState("12");
  const [monthlyRent, setMonthlyRent] = useState(presetMonthlyRent || "");
  const [depositAmount, setDepositAmount] = useState("");
  const [signedDate, setSignedDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!open) return;
    setListingId(presetListingId ?? null);
    setListingLabel(presetListingLabel || "");
    setClientId(null);
    setClientLabel("");
    setStartDate(new Date().toISOString().slice(0, 10));
    setDurationMonths("12");
    setMonthlyRent(presetMonthlyRent || "");
    setDepositAmount("");
    setSignedDate(new Date().toISOString().slice(0, 10));
  }, [open, presetListingId, presetListingLabel, presetMonthlyRent]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!listingId || !clientId) throw new Error("RENT Listing and Tenant are required.");
      return contractsApi.createLease({
        listing_id: listingId,
        client_id: clientId,
        start_date: startDate,
        duration_months: Number(durationMonths),
        monthly_rent: Number(monthlyRent),
        deposit_amount: depositAmount !== "" ? Number(depositAmount) : null,
        signed_date: signedDate,
      });
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["contracts"] });
      qc.invalidateQueries({ queryKey: ["listings"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["analytics"] });
      pushSuccess(
        "Lease signed atomically",
        `Contract #${created.contract_id} created with ${created.payments.length} monthly installments.`
      );
      onClose();
      navigate(`/contracts/${created.contract_id}`);
    },
    onError: (err) => pushError("Could not sign lease", err),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sign New Lease Contract"
      subtitle="Atomically creates lease contract, generates monthly payment schedule, and closes the RENT listing (FR8)."
      maxWidth="lg"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <AsyncSelect
          label="Open RENT Listing"
          required
          disabled={Boolean(presetListingId)}
          placeholder="Search open RENT listing..."
          value={listingId}
          selectedLabel={listingLabel}
          fetcher={(q) => fetchOpenListingOptions(q, "RENT")}
          onChange={(opt) => {
            setListingId(opt?.value ?? null);
            setListingLabel(opt?.label ?? "");
            if (opt?.raw?.asking_price) setMonthlyRent(opt.raw.asking_price);
          }}
        />
        <AsyncSelect
          label="Tenant (Client)"
          required
          placeholder="Search tenant by name or FIN..."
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
            <label className="mb-1 block text-xs font-medium text-slate-700">Start Date</label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Duration (Months, 1–60)</label>
            <input
              type="number"
              required
              min="1"
              max="60"
              value={durationMonths}
              onChange={(e) => setDurationMonths(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Monthly Rent (AZN)</label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={monthlyRent}
              onChange={(e) => setMonthlyRent(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Deposit (AZN, blank = 1 mo rent)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              placeholder="Defaults to monthly rent"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Signed Date</label>
          <input
            type="date"
            required
            value={signedDate}
            onChange={(e) => setSignedDate(e.target.value)}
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
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {mutation.isPending ? "Signing Lease..." : "Sign Lease & Generate Schedule"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
