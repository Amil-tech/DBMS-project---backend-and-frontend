import { agentsApi } from "../../api/agents";
import { clientsApi } from "../../api/clients";
import { listingsApi } from "../../api/listings";
import { propertiesApi } from "../../api/properties";
import { AsyncOption } from "../ui/AsyncSelect";
import { Agent } from "../../types/agent";
import { Client } from "../../types/client";
import { ActiveListingView } from "../../types/listing";
import { Property } from "../../types/property";

export async function fetchClientOptions(query: string): Promise<AsyncOption<Client>[]> {
  const res = await clientsApi.list({ search: query || undefined, page: 1, page_size: 20 });
  return res.items.map((c) => ({
    value: c.client_id,
    label: `${c.first_name} ${c.last_name} (${c.fin_code})`,
    sublabel: c.phone,
    raw: c,
  }));
}

export async function fetchAgentOptions(query: string): Promise<AsyncOption<Agent>[]> {
  const res = await agentsApi.list({ is_active: true, search: query || undefined, page: 1, page_size: 20 });
  return res.items.map((a) => ({
    value: a.agent_id,
    label: `${a.first_name} ${a.last_name}`,
    sublabel: `${a.office_name || ""} · ${a.license_no}`,
    raw: a,
  }));
}

export async function fetchPropertyOptions(query: string): Promise<AsyncOption<Property>[]> {
  const res = await propertiesApi.list({ search: query || undefined, page: 1, page_size: 20 });
  return res.items.map((p) => ({
    value: p.property_id,
    label: `#${p.property_id} · ${p.street_address}`,
    sublabel: `${p.district_name}, ${p.city_name} · ${p.property_type} · Owner: ${p.owner_name}`,
    raw: p,
  }));
}

export async function fetchOpenListingOptions(
  query: string,
  listingType?: "SALE" | "RENT"
): Promise<AsyncOption<ActiveListingView>[]> {
  const res = await listingsApi.listOpen({
    search: query || undefined,
    listing_type: listingType,
    page: 1,
    page_size: 20,
  });
  return res.items.map((l) => ({
    value: l.listing_id,
    label: `#${l.listing_id} · ${l.street_address} (${l.listing_type})`,
    sublabel: `${l.district_name} · ${Number(l.asking_price).toLocaleString()} AZN · ${l.agent_name}`,
    raw: l,
  }));
}
