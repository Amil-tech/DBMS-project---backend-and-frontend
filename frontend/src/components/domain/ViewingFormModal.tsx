import React, { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { viewingsApi } from "../../api/viewings";
import { useRole } from "../../context/RoleContext";
import { useToast } from "../../context/ToastContext";
import { AsyncSelect } from "../ui/AsyncSelect";
import { Modal } from "../ui/Modal";
import { fetchAgentOptions, fetchClientOptions, fetchOpenListingOptions } from "./selectFetchers";

interface ViewingFormModalProps {
  open: boolean;
  onClose: () => void;
  presetListingId?: number;
  presetListingLabel?: string;
}

export function ViewingFormModal({
  open,
  onClose,
  presetListingId,
  presetListingLabel,
}: ViewingFormModalProps) {
  const qc = useQueryClient();
  const { activeAgentId } = useRole();
  const { pushSuccess, pushError } = useToast();

  const [listingId, setListingId] = useState<number | null>(presetListingId ?? null);
  const [listingLabel, setListingLabel] = useState(presetListingLabel || "");
  const [clientId, setClientId] = useState<number | null>(null);
  const [clientLabel, setClientLabel] = useState("");
  const [agentId, setAgentId] = useState<number | null>(activeAgentId);
  const [agentLabel, setAgentLabel] = useState("");
  const [scheduledAt, setScheduledAt] = useState(() => {
    const d = new Date(Date.now() + 24 * 3600 * 1000);
    return d.toISOString().slice(0, 16);
  });

  useEffect(() => {
    if (!open) return;
    setListingId(presetListingId ?? null);
    setListingLabel(presetListingLabel || "");
    setClientId(null);
    setClientLabel("");
    setAgentId(activeAgentId);
    setAgentLabel(activeAgentId ? `Agent #${activeAgentId}` : "");
  }, [open, presetListingId, presetListingLabel, activeAgentId]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!listingId || !clientId || !agentId) throw new Error("Listing, Client, and Agent are required.");
      return viewingsApi.create({
        listing_id: listingId,
        client_id: clientId,
        agent_id: agentId,
        scheduled_at: scheduledAt,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["viewings"] });
      if (listingId) qc.invalidateQueries({ queryKey: ["listing", listingId] });
      pushSuccess("Viewing scheduled");
      onClose();
    },
    onError: (err) => pushError("Could not schedule viewing", err),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule Viewing"
      subtitle="Only open listings, non-owner clients, and active agents are permitted (BR6)."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <AsyncSelect
          label="Open Listing"
          required
          disabled={Boolean(presetListingId)}
          placeholder="Search open listing..."
          value={listingId}
          selectedLabel={listingLabel}
          fetcher={(q) => fetchOpenListingOptions(q)}
          onChange={(opt) => {
            setListingId(opt?.value ?? null);
            setListingLabel(opt?.label ?? "");
          }}
        />
        <AsyncSelect
          label="Prospective Client"
          required
          placeholder="Search client..."
          value={clientId}
          selectedLabel={clientLabel}
          fetcher={fetchClientOptions}
          onChange={(opt) => {
            setClientId(opt?.value ?? null);
            setClientLabel(opt?.label ?? "");
          }}
        />
        <AsyncSelect
          label="Conducting Agent"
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
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Scheduled Date & Time</label>
          <input
            type="datetime-local"
            required
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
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
            {mutation.isPending ? "Scheduling..." : "Schedule Viewing"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
