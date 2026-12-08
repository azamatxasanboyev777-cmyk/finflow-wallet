import { getDatabase } from "@netlify/database";

export function getDb() {
  return getDatabase();
}

export function buildMapLinks(locationName, latitude, longitude) {
  const hasCoords =
    typeof latitude === "number" &&
    Number.isFinite(latitude) &&
    typeof longitude === "number" &&
    Number.isFinite(longitude);

  if (hasCoords) {
    const lat = Math.round(latitude * 1000000) / 1000000;
    const lng = Math.round(longitude * 1000000) / 1000000;
    const dLon = 0.008;
    const dLat = 0.005;
    return {
      latitude: lat,
      longitude: lng,
      map_url: `https://www.google.com/maps?q=${lat},${lng}`,
      embed_url: `https://www.openstreetmap.org/export/embed.html?bbox=${lng - dLon},${lat - dLat},${lng + dLon},${lat + dLat}&layer=mapnik&marker=${lat},${lng}`,
    };
  }

  const trimmedName = typeof locationName === "string" ? locationName.trim() : "";
  return {
    latitude: null,
    longitude: null,
    map_url: trimmedName
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmedName)}`
      : null,
    embed_url: null,
  };
}

export function formatAccount(row) {
  const balance = Number(row.balance ?? 0);
  const monthlyLimit = Number(row.monthly_limit ?? 0);
  const monthlySpent = Number(row.monthly_spent ?? 0);
  const limitUsagePct =
    monthlyLimit > 0 ? Math.round((monthlySpent / monthlyLimit) * 1000) / 10 : 0;

  return {
    id: Number(row.id),
    name: row.name,
    type: row.type,
    currency: row.currency,
    balance,
    monthly_limit: monthlyLimit,
    monthly_spent: monthlySpent,
    limit_usage_pct: limitUsagePct,
    limit_exceeded: monthlyLimit > 0 && monthlySpent > monthlyLimit,
    transaction_count: Number(row.transaction_count ?? 0),
    color: row.color,
    created_at: row.created_at,
  };
}

export function formatTransaction(row) {
  const locationName = row.location_name ?? "";
  const rawLat = row.latitude !== null && row.latitude !== undefined ? Number(row.latitude) : null;
  const rawLng = row.longitude !== null && row.longitude !== undefined ? Number(row.longitude) : null;
  const links = buildMapLinks(locationName, rawLat, rawLng);

  return {
    id: Number(row.id),
    account_id: Number(row.account_id),
    account_name: row.account_name ?? undefined,
    account_type: row.account_type ?? undefined,
    type: row.type,
    category: row.category,
    amount: Number(row.amount),
    description: row.description ?? "",
    location_name: locationName,
    latitude: links.latitude,
    longitude: links.longitude,
    map_url: links.map_url,
    embed_url: links.embed_url,
    occurred_at: String(row.occurred_at).slice(0, 10),
    created_at: row.created_at,
  };
}
