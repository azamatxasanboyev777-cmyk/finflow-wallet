export const ACCOUNT_TYPE_LABELS = {
  card: "Bank kartasi",
  cash: "Naqd pul",
  savings: "Jamg'arma",
};

export const EXPENSE_CATEGORIES = [
  "Oziq-ovqat",
  "Transport",
  "Kommunal",
  "Ta'lim",
  "Salomatlik",
  "Ko'ngilochar",
  "Boshqa",
];

export const INCOME_CATEGORIES = [
  "Maosh",
  "Frilans",
  "Bonus",
  "Jamg'arma",
  "Qaytarilgan qarz",
  "Boshqa",
];

export const PRESET_LOCATIONS = [
  { name: "Tashkent City Park", latitude: 41.3167, longitude: 69.2484 },
  { name: "Korzinka Chilonzor", latitude: 41.2858, longitude: 69.2036 },
  { name: "Amir Temur xiyoboni", latitude: 41.3111, longitude: 69.2797 },
  { name: "Samarqand Darvoza", latitude: 41.3175, longitude: 69.2297 },
  { name: "Chorsu bozori", latitude: 41.3266, longitude: 69.2345 },
];

export const ACCOUNT_COLORS = [
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
  "#06b6d4",
];

export function formatMoney(amount, currency = "UZS") {
  const num = Number(amount || 0);
  const formatted = new Intl.NumberFormat("uz-UZ", {
    maximumFractionDigits: 2,
  }).format(num);
  return currency === "UZS" ? `${formatted} so'm` : `${formatted} ${currency}`;
}

export function exportTransactionsToCSV(transactions) {
  const headers = [
    "ID",
    "Sana",
    "Hamyon",
    "Tur",
    "Kategoriya",
    "Summa",
    "Joylashuv",
    "Koordinata",
    "Izoh",
  ];
  const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const rows = transactions.map((tx) =>
    [
      tx.id,
      tx.occurred_at,
      tx.account_name || tx.account_id,
      tx.type === "income" ? "Kirim" : "Chiqim",
      tx.category,
      tx.amount,
      tx.location_name || "",
      tx.latitude !== null && tx.longitude !== null
        ? `${tx.latitude}, ${tx.longitude}`
        : "",
      tx.description,
    ]
      .map(escape)
      .join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `finflow-tranzaksiyalar-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
