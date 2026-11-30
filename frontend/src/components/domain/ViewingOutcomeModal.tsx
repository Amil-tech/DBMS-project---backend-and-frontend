import React, { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { viewingsApi } from "../../api/viewings";
import { useToast } from "../../context/ToastContext";
import { ViewingStatus } from "../../types/common";
import { Modal } from "../ui/Modal";

interface ViewingOutcomeModalProps {
  open: boolean;
  onClose: () => void;
  viewing: {
    viewing_id: number;
    listing_id: number;
    status: string;
    rating: number | null;
  } | null;
}

export function ViewingOutcomeModal({ open, onClose, viewing }: ViewingOutcomeModalProps) {
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();
  const [status, setStatus] = useState<ViewingStatus>("DONE");
  const [rating, setRating] = useState<number | null>(null);

  useEffect(() => {
    if (viewing && open) {
      setStatus((viewing.status as ViewingStatus) === "CANCELLED" ? "CANCELLED" : "DONE");
      setRating(viewing.rating);
    }
  }, [viewing, open]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!viewing) throw new Error("No viewing selected");
      return viewingsApi.update(viewing.viewing_id, {
        status,
        rating: status === "DONE" ? rating : null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["viewings"] });
      if (viewing) qc.invalidateQueries({ queryKey: ["listing", viewing.listing_id] });
      pushSuccess("Viewing outcome updated");
      onClose();
    },
    onError: (err) => pushError("Failed to update viewing", err),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Update Viewing #${viewing?.viewing_id ?? ""}`}
      subtitle="Ratings (1–5) can only be recorded when viewing status is DONE (BR6)."
      maxWidth="md"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Outcome Status</label>
          <select
            value={status}
            onChange={(e) => {
              const next = e.target.value as ViewingStatus;
              setStatus(next);
              if (next !== "DONE") setRating(null);
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="SCHEDULED">SCHEDULED</option>
            <option value="DONE">DONE</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Client Rating {status !== "DONE" && <span className="text-slate-400">(Requires DONE)</span>}
          </label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                disabled={status !== "DONE"}
                onClick={() => setRating(rating === star ? null : star)}
                className={`rounded-lg border p-2 transition-colors ${
                  rating !== null && star <= rating
                    ? "border-amber-400 bg-amber-50 text-amber-500"
                    : "border-slate-200 text-slate-300 hover:text-slate-400"
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <Star className="h-5 w-5 fill-current" />
              </button>
            ))}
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
            {mutation.isPending ? "Saving..." : "Save Outcome"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
