import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Edit3, Plus, Trash2 } from "lucide-react";
import { propertiesApi } from "../api/properties";
import { ListingFormModal } from "../components/domain/ListingFormModal";
import { PropertyFormModal } from "../components/domain/PropertyFormModal";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { StatusBadge } from "../components/ui/StatusBadge";
import { ErrorAlert } from "../components/ui/ToastContainer";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage } from "../utils/errors";
import { formatAZN, formatDate } from "../utils/format";

export function PropertyDetailPage() {
  const { id } = useParams();
  const propertyId = Number(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();

  const [editOpen, setEditOpen] = useState(false);
  const [listingOpen, setListingOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const propQuery = useQuery({
    queryKey: ["property", propertyId],
    queryFn: () => propertiesApi.get(propertyId),
    enabled: Number.isFinite(propertyId),
  });

  const deleteMutation = useMutation({
    mutationFn: () => propertiesApi.delete(propertyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["properties"] });
      pushSuccess("Property deleted");
      navigate("/properties");
    },
    onError: (err) => {
      setDeleteConfirm(false);
      pushError("Cannot delete property", err);
    },
  });

  if (propQuery.isLoading) return <div className="py-12 text-center text-slate-400">Loading property...</div>;
  if (propQuery.isError) return <ErrorAlert message={extractErrorMessage(propQuery.error)} />;
  const p = propQuery.data;
  if (!p) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/properties" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Properties
          </Link>
          <div className="mt-1 flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              Property #{p.property_id} · {p.street_address}
            </h1>
            <StatusBadge status={p.property_type} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {p.district_name}, {p.city_name} · {p.area_sqm} m² · Built {p.year_built ?? "N/A"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Edit3 className="h-4 w-4" /> Edit Property
          </button>
          <button
            type="button"
            disabled={p.has_open_listing}
            title={
              p.has_open_listing
                ? `Property already has open listing #${p.open_listing_id} (BR3)`
                : "Create new listing"
            }
            onClick={() => setListingOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {p.has_open_listing ? `Open Listing #${p.open_listing_id}` : "Create Listing"}
          </button>
          <button
            type="button"
            onClick={() => setDeleteConfirm(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Current Owner</h2>
          <Link
            to={`/clients/${p.owner_id}`}
            className="mt-2 block text-lg font-semibold text-indigo-600 hover:underline"
          >
            {p.owner_name}
          </Link>
          <div className="mt-1 font-mono text-xs text-slate-500">FIN: {p.owner_fin}</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {p.property_type} Specifications
          </h2>
          {p.apartment && (
            <div className="mt-2 space-y-1 text-sm text-slate-700">
              <div>Floor: <strong>{p.apartment.floor_no}</strong> of <strong>{p.apartment.total_floors}</strong></div>
              <div>Rooms: <strong>{p.apartment.room_count}</strong></div>
            </div>
          )}
          {p.house && (
            <div className="mt-2 space-y-1 text-sm text-slate-700">
              <div>Land Area: <strong>{p.house.land_area_sqm} m²</strong></div>
              <div>Floors: <strong>{p.house.floor_count}</strong> · Rooms: <strong>{p.house.room_count}</strong></div>
            </div>
          )}
          {p.commercial_property && (
            <div className="mt-2 space-y-1 text-sm text-slate-700">
              <div>Usage Type: <strong>{p.commercial_property.usage_type}</strong></div>
              <div>Parking Spaces: <strong>{p.commercial_property.parking_spaces}</strong></div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Amenities ({p.amenities.length})
          </h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {p.amenities.length === 0 ? (
              <span className="text-sm text-slate-400">No amenities recorded.</span>
            ) : (
              p.amenities.map((a) => (
                <span
                  key={a.amenity_id}
                  className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                >
                  {a.name}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Listing History */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-slate-900">
          Listing History ({p.listings.length})
        </h2>
        {p.listings.length === 0 ? (
          <p className="text-sm text-slate-500">This property has never been listed.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                  <th className="py-2 pr-4">Listing</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4 text-right">Asking Price</th>
                  <th className="py-2 pr-4">Agent</th>
                  <th className="py-2 pr-4">Listed</th>
                  <th className="py-2 pr-4">Closed</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {p.listings.map((l) => (
                  <tr
                    key={l.listing_id}
                    onClick={() => navigate(`/listings/${l.listing_id}`)}
                    className="cursor-pointer hover:bg-indigo-50/40"
                  >
                    <td className="py-2.5 pr-4 font-mono text-xs text-indigo-600">#{l.listing_id}</td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge status={l.listing_type} />
                    </td>
                    <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">{formatAZN(l.asking_price)}</td>
                    <td className="py-2.5 pr-4">{l.agent_name}</td>
                    <td className="py-2.5 pr-4">{formatDate(l.listed_date)}</td>
                    <td className="py-2.5 pr-4">{formatDate(l.closed_date)}</td>
                    <td className="py-2.5">
                      <StatusBadge status={l.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PropertyFormModal open={editOpen} onClose={() => setEditOpen(false)} existing={p} />
      <ListingFormModal
        open={listingOpen}
        onClose={() => setListingOpen(false)}
        presetPropertyId={p.property_id}
        presetPropertyLabel={`#${p.property_id} · ${p.street_address}`}
        onCreated={(lid) => navigate(`/listings/${lid}`)}
      />
      <ConfirmDialog
        open={deleteConfirm}
        title={`Delete Property #${p.property_id}?`}
        description="Properties with existing listing history cannot be deleted (ON DELETE RESTRICT)."
        confirmLabel="Delete Property"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
        onCancel={() => setDeleteConfirm(false)}
      />
    </div>
  );
}
