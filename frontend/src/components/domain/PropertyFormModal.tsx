import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { propertiesApi } from "../../api/properties";
import { referenceApi } from "../../api/reference";
import { useToast } from "../../context/ToastContext";
import { CommercialUsageType, PropertyType } from "../../types/common";
import { Property } from "../../types/property";
import { AsyncSelect } from "../ui/AsyncSelect";
import { Modal } from "../ui/Modal";
import { fetchClientOptions } from "./selectFetchers";

interface PropertyFormModalProps {
  open: boolean;
  onClose: () => void;
  existing?: Property | null;
  onSaved?: (prop: Property) => void;
}

export function PropertyFormModal({ open, onClose, existing, onSaved }: PropertyFormModalProps) {
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();
  const isEdit = Boolean(existing);

  const [ownerId, setOwnerId] = useState<number | null>(null);
  const [ownerLabel, setOwnerLabel] = useState("");
  const [cityId, setCityId] = useState<number | "">("");
  const [districtId, setDistrictId] = useState<number | "">("");
  const [streetAddress, setStreetAddress] = useState("");
  const [areaSqm, setAreaSqm] = useState("");
  const [yearBuilt, setYearBuilt] = useState("");
  const [propertyType, setPropertyType] = useState<PropertyType>("APARTMENT");

  // Subtype states
  const [floorNo, setFloorNo] = useState("1");
  const [totalFloors, setTotalFloors] = useState("9");
  const [aptRooms, setAptRooms] = useState("2");

  const [landAreaSqm, setLandAreaSqm] = useState("300");
  const [floorCount, setFloorCount] = useState("2");
  const [houseRooms, setHouseRooms] = useState("4");

  const [usageType, setUsageType] = useState<CommercialUsageType>("OFFICE");
  const [parkingSpaces, setParkingSpaces] = useState("2");

  const [amenityIds, setAmenityIds] = useState<number[]>([]);

  const citiesQuery = useQuery({ queryKey: ["cities"], queryFn: referenceApi.listCities });
  const districtsQuery = useQuery({
    queryKey: ["districts", cityId || "all"],
    queryFn: () => referenceApi.listDistricts(cityId ? Number(cityId) : undefined),
  });
  const amenitiesQuery = useQuery({ queryKey: ["amenities"], queryFn: referenceApi.listAmenities });

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setOwnerId(existing.owner_id);
      setOwnerLabel(
        existing.owner_name ? `${existing.owner_name} (${existing.owner_fin || ""})` : `#${existing.owner_id}`
      );
      setCityId(existing.city_id || "");
      setDistrictId(existing.district_id);
      setStreetAddress(existing.street_address);
      setAreaSqm(String(existing.area_sqm));
      setYearBuilt(existing.year_built ? String(existing.year_built) : "");
      setPropertyType(existing.property_type);
      if (existing.apartment) {
        setFloorNo(String(existing.apartment.floor_no));
        setTotalFloors(String(existing.apartment.total_floors));
        setAptRooms(String(existing.apartment.room_count));
      }
      if (existing.house) {
        setLandAreaSqm(String(existing.house.land_area_sqm));
        setFloorCount(String(existing.house.floor_count));
        setHouseRooms(String(existing.house.room_count));
      }
      if (existing.commercial_property) {
        setUsageType(existing.commercial_property.usage_type);
        setParkingSpaces(String(existing.commercial_property.parking_spaces));
      }
      setAmenityIds(existing.amenities.map((a) => a.amenity_id));
    } else {
      setOwnerId(null);
      setOwnerLabel("");
      setCityId("");
      setDistrictId("");
      setStreetAddress("");
      setAreaSqm("");
      setYearBuilt("");
      setPropertyType("APARTMENT");
      setFloorNo("3");
      setTotalFloors("12");
      setAptRooms("2");
      setLandAreaSqm("350");
      setFloorCount("2");
      setHouseRooms("4");
      setUsageType("OFFICE");
      setParkingSpaces("2");
      setAmenityIds([]);
    }
  }, [open, existing]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!ownerId || !districtId) throw new Error("Owner and District are required.");
      const payload: Record<string, unknown> = {
        owner_id: ownerId,
        district_id: Number(districtId),
        street_address: streetAddress.trim(),
        area_sqm: Number(areaSqm),
        year_built: yearBuilt ? Number(yearBuilt) : null,
        amenity_ids: amenityIds,
      };
      if (!isEdit) {
        payload.property_type = propertyType;
      } else {
        payload.clear_year_built = !yearBuilt;
      }

      if (propertyType === "APARTMENT") {
        payload.apartment = {
          floor_no: Number(floorNo),
          total_floors: Number(totalFloors),
          room_count: Number(aptRooms),
        };
      } else if (propertyType === "HOUSE") {
        payload.house = {
          land_area_sqm: Number(landAreaSqm),
          floor_count: Number(floorCount),
          room_count: Number(houseRooms),
        };
      } else {
        payload.commercial_property = {
          usage_type: usageType,
          parking_spaces: Number(parkingSpaces),
        };
      }

      if (isEdit && existing) {
        return propertiesApi.update(existing.property_id, payload);
      }
      return propertiesApi.create(payload);
    },
    onSuccess: (prop) => {
      qc.invalidateQueries({ queryKey: ["properties"] });
      if (existing) qc.invalidateQueries({ queryKey: ["property", existing.property_id] });
      pushSuccess(isEdit ? "Property updated" : "Property registered", prop.street_address);
      onSaved?.(prop);
      onClose();
    },
    onError: (err) => pushError("Failed to save property", err),
  });

  const toggleAmenity = (id: number) => {
    setAmenityIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Property #${existing?.property_id}` : "Register New Property"}
      subtitle={
        isEdit
          ? "Property type is locked after creation (BR2)."
          : "Creates base property, type-specific subclass, and amenities atomically."
      }
      maxWidth="2xl"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <AsyncSelect
              label="Owner (Client)"
              required
              placeholder="Search client by name, FIN code, or phone..."
              value={ownerId}
              selectedLabel={ownerLabel}
              fetcher={fetchClientOptions}
              onChange={(opt) => {
                setOwnerId(opt?.value ?? null);
                setOwnerLabel(opt?.label ?? "");
              }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
            <select
              value={cityId}
              onChange={(e) => {
                setCityId(e.target.value ? Number(e.target.value) : "");
                setDistrictId("");
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">All Cities</option>
              {citiesQuery.data?.map((c) => (
                <option key={c.city_id} value={c.city_id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              District <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value ? Number(e.target.value) : "")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Select District</option>
              {districtsQuery.data?.map((d) => (
                <option key={d.district_id} value={d.district_id}>
                  {d.name} ({d.city_name})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Street Address <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={streetAddress}
              onChange={(e) => setStreetAddress(e.target.value)}
              placeholder="e.g. 42 Nizami St, Apt 18"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Area (m²) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              required
              step="0.01"
              min="1"
              value={areaSqm}
              onChange={(e) => setAreaSqm(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Year Built (1850–2030)</label>
            <input
              type="number"
              min="1850"
              max="2030"
              value={yearBuilt}
              onChange={(e) => setYearBuilt(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Property Type {isEdit && <span className="text-slate-400">(Locked)</span>}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(["APARTMENT", "HOUSE", "COMMERCIAL"] as PropertyType[]).map((t) => (
              <button
                key={t}
                type="button"
                disabled={isEdit}
                onClick={() => setPropertyType(t)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  propertyType === t
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Subclass Specific Fields */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {propertyType} Specifications
          </div>
          {propertyType === "APARTMENT" && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Floor No (-2 to total)</label>
                <input
                  type="number"
                  required
                  min="-2"
                  value={floorNo}
                  onChange={(e) => setFloorNo(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Total Floors</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={totalFloors}
                  onChange={(e) => setTotalFloors(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Rooms</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={aptRooms}
                  onChange={(e) => setAptRooms(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          )}

          {propertyType === "HOUSE" && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Land Area (m²)</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  min="1"
                  value={landAreaSqm}
                  onChange={(e) => setLandAreaSqm(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Floors</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={floorCount}
                  onChange={(e) => setFloorCount(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Rooms</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={houseRooms}
                  onChange={(e) => setHouseRooms(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          )}

          {propertyType === "COMMERCIAL" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Usage Type</label>
                <select
                  value={usageType}
                  onChange={(e) => setUsageType(e.target.value as CommercialUsageType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  <option value="OFFICE">OFFICE</option>
                  <option value="RETAIL">RETAIL</option>
                  <option value="WAREHOUSE">WAREHOUSE</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Parking Spaces</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={parkingSpaces}
                  onChange={(e) => setParkingSpaces(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          )}
        </div>

        {/* Amenities */}
        <div>
          <label className="mb-2 block text-xs font-medium text-slate-700">Amenities</label>
          <div className="flex flex-wrap gap-2">
            {amenitiesQuery.data?.map((a) => {
              const checked = amenityIds.includes(a.amenity_id);
              return (
                <button
                  key={a.amenity_id}
                  type="button"
                  onClick={() => toggleAmenity(a.amenity_id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    checked
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {a.name}
                </button>
              );
            })}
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
            {mutation.isPending ? "Saving..." : isEdit ? "Save Changes" : "Register Property"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
