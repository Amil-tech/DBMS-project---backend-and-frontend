import React, { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { listingsApi } from "../../api/listings";
import { useRole } from "../../context/RoleContext";
import { useToast } from "../../context/ToastContext";
import { ListingType } from "../../types/common";
import { AsyncSelect } from "../ui/AsyncSelect";
import { Modal } from "../ui/Modal";
import { fetchAgentOptions, fetchPropertyOptions } from "./selectFetchers";

interface ListingFormModalProps {
  open: boolean;
  onClose: () => void;
  presetPropertyId?: number;
  presetPropertyLabel?: string;
  onCreated?: (listingId: number) => void;
}

export function ListingFormModal({
  open,
  onClose,
  presetPropertyId,
  presetPropertyLabel,
  onCreated,
}: ListingFormModalProps) {
  const qc = useQueryClient();
  const { activeAgentId } = useRole();
  const { pushSuccess, pushError } = useToast();

  const [propertyId, setPropertyId] = useState<number | null>(presetPropertyId ?? null);
  const [propertyLabel, setPropertyLabel] = useState(presetPropertyLabel || "");
  const [agentId, setAgentId] = useState<number | null>(activeAgentId);
  const [agentLabel, setAgentLabel] = useState("");
  const [listingType, setListingType] = useState<ListingType>("SALE");
  const [askingPrice, setAskingPrice] = useState("");
  const [listedDate, setListedDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!open) return;
    setPropertyId(presetPropertyId ?? null);
    setPropertyLabel(presetPropertyLabel || "");
    setAgentId(activeAgentId);
    setAgentLabel(activeAgentId ? `Agent #${activeAgentId}` : "");
    setListingType("SALE");
    setAskingPrice("");
    setListedDate(new Date().toISOString().slice(0, 10));
  }, [open, presetPropertyId, presetPropertyLabel, activeAgentId]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!propertyId || !agentId) throw new Error("Property and Agent are required.");
      return listingsApi.create({
        property_id: propertyId,
        agent_id: agentId,
        listing_type: listingType,
        asking_price: Number(askingPrice),
        listed_date: listedDate,
      });
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["listings"] });
      qc.invalidateQueries({ queryKey: ["properties"] });
      if (presetPropertyId) qc.invalidateQueries({ queryKey: ["property", presetPropertyId] });
      pushSuccess("Listing created", `Listing #${created.listing_id} is now ACTIVE.`);
      onCreated?.(created.listing_id);
      onClose();
    },
    onError: (err) => pushError("Could not create listing", err),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create New Listing"
      subtitle="At most one open listing (ACTIVE / UNDER_OFFER) is allowed per property (BR3)."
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
          label="Property"
          required
          disabled={Boolean(presetPropertyId)}
          placeholder="Search property by address or owner..."
          value={propertyId}
          selectedLabel={propertyLabel}
          fetcher={fetchPropertyOptions}
          onChange={(opt) => {
            setPropertyId(opt?.value ?? null);
            setPropertyLabel(opt?.label ?? "");
          }}
        />

        <AsyncSelect
          label="Responsible Active Agent"
          required
          placeholder="Search active agent..."
          value={agentId}
          selectedLabel={agentLabel}
          fetcher={fetchAgentOptions}
          onChange={(opt) => {
            setAgentId(opt?.value ?? null);
            setAgentLabel(opt?.label ?? "");
          }}
        />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Listing Type</label>
            <select
              value={listingType}
              onChange={(e) => setListingType(e.target.value as ListingType)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="SALE">SALE</option>
              <option value="RENT">RENT (Monthly)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Asking Price (AZN) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={askingPrice}
              onChange={(e) => setAskingPrice(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Listed Date</label>
          <input
            type="date"
            required
            value={listedDate}
            onChange={(e) => setListedDate(e.target.value)}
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
            {mutation.isPending ? "Publishing..." : "Publish Listing"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
