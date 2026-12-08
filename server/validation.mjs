import { HttpError, parsePositiveInt } from "./http.mjs";

export const ACCOUNT_TYPES = ["card", "cash", "savings"];
export const TRANSACTION_TYPES = ["income", "expense"];
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_DIGITS_RE = /^998\d{9}$/;

function parseNonNegativeNumber(raw, fieldLabel) {
  if (raw === undefined || raw === null || raw === "") {
    return 0;
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    throw new HttpError(`${fieldLabel} 0 yoki musbat son bo'lishi kerak`, 400);
  }
  return Math.round(num * 100) / 100;
}

function parsePositiveNumber(raw, fieldLabel) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) {
    throw new HttpError(`${fieldLabel} 0 dan katta son bo'lishi kerak`, 400);
  }
  return Math.round(num * 100) / 100;
}

function normalizeDate(raw) {
  if (raw === undefined || raw === null || raw === "") {
    return new Date().toISOString().slice(0, 10);
  }
  if (typeof raw !== "string" || !ISO_DATE_RE.test(raw.trim())) {
    throw new HttpError("Sana YYYY-MM-DD formatida bo'lishi kerak", 400);
  }
  const parsed = new Date(`${raw.trim()}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new HttpError("Sana noto'g'ri ko'rsatilgan", 400);
  }
  return raw.trim();
}

export function normalizeUzPhone(raw) {
  const digits = String(raw ?? "").replace(/\D/g, "");
  const normalized = digits.length === 9 ? `998${digits}` : digits;
  if (!PHONE_DIGITS_RE.test(normalized)) {
    throw new HttpError(
      "Telefon raqami to'g'ri formatda bo'lishi kerak (masalan: +998 90 123 45 67)",
      400
    );
  }
  return `+${normalized}`;
}

export function validateAuthInput(body) {
  const mode = body.mode === "login" ? "login" : "register";
  const phone = normalizeUzPhone(body.phone);
  const pin = typeof body.pin === "string" ? body.pin.trim() : "";

  if (pin.length < 4 || pin.length > 32) {
    throw new HttpError(
      "Xavfsizlik PIN/paroli kamida 4 ta belgidan iborat bo'lishi kerak",
      400
    );
  }

  if (mode === "login") {
    return { mode, phone, pin };
  }

  const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
  if (fullName.length < 3 || fullName.length > 80) {
    throw new HttpError(
      "Ism va familiya kamida 3 ta belgidan iborat bo'lishi kerak",
      400
    );
  }

  if (body.accepted_terms !== true) {
    throw new HttpError(
      "Davom etish uchun xavfsizlik va maxfiylik shartlarini tasdiqlang",
      400
    );
  }

  return { mode, fullName, phone, pin, acceptedTerms: true };
}

export function validateAccountCreate(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 60) {
    throw new HttpError("Hamyon nomi 2 dan 60 tagacha belgidan iborat bo'lishi kerak", 400);
  }

  const type = typeof body.type === "string" ? body.type.trim() : "card";
  if (!ACCOUNT_TYPES.includes(type)) {
    throw new HttpError("Hamyon turi faqat card, cash yoki savings bo'lishi mumkin", 400);
  }

  const currency =
    typeof body.currency === "string" && body.currency.trim()
      ? body.currency.trim().toUpperCase().slice(0, 6)
      : "UZS";

  const balance = parseNonNegativeNumber(body.balance, "Boshlang'ich balans");
  const monthlyLimit = parseNonNegativeNumber(body.monthly_limit, "Oylik limit");

  const color =
    typeof body.color === "string" && HEX_COLOR_RE.test(body.color.trim())
      ? body.color.trim()
      : "#10b981";

  return { name, type, currency, balance, monthlyLimit, color };
}

export function validateAccountUpdate(body) {
  const updates = {};

  if (body.name !== undefined) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 60) {
      throw new HttpError("Hamyon nomi 2 dan 60 tagacha belgidan iborat bo'lishi kerak", 400);
    }
    updates.name = name;
  }

  if (body.type !== undefined) {
    const type = typeof body.type === "string" ? body.type.trim() : "";
    if (!ACCOUNT_TYPES.includes(type)) {
      throw new HttpError("Hamyon turi faqat card, cash yoki savings bo'lishi mumkin", 400);
    }
    updates.type = type;
  }

  if (body.monthly_limit !== undefined) {
    updates.monthlyLimit = parseNonNegativeNumber(body.monthly_limit, "Oylik limit");
  }

  if (body.color !== undefined) {
    if (typeof body.color !== "string" || !HEX_COLOR_RE.test(body.color.trim())) {
      throw new HttpError("Rang #RRGGBB formatida bo'lishi kerak", 400);
    }
    updates.color = body.color.trim();
  }

  if (Object.keys(updates).length === 0) {
    throw new HttpError("Yangilash uchun kamida bitta maydon yuboring", 400);
  }

  return updates;
}

function validateLocationFields(body, fallback = {}) {
  const locationName =
    body.location_name !== undefined
      ? typeof body.location_name === "string"
        ? body.location_name.trim().slice(0, 120)
        : ""
      : fallback.location_name ?? "";

  const hasLat = body.latitude !== undefined && body.latitude !== null && body.latitude !== "";
  const hasLng = body.longitude !== undefined && body.longitude !== null && body.longitude !== "";

  if (hasLat !== hasLng) {
    throw new HttpError(
      "Joylashuv koordinatalari (latitude va longitude) ikkalasi ham birga yuborilishi kerak",
      400
    );
  }

  let latitude =
    body.latitude === null || body.latitude === ""
      ? null
      : fallback.latitude ?? null;
  let longitude =
    body.longitude === null || body.longitude === ""
      ? null
      : fallback.longitude ?? null;

  if (hasLat && hasLng) {
    const lat = Number(body.latitude);
    const lng = Number(body.longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      throw new HttpError("Kenglik (latitude) -90 dan 90 gacha bo'lishi kerak", 400);
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      throw new HttpError("Uzunlik (longitude) -180 dan 180 gacha bo'lishi kerak", 400);
    }
    latitude = Math.round(lat * 1000000) / 1000000;
    longitude = Math.round(lng * 1000000) / 1000000;
  }

  return { locationName, latitude, longitude };
}

export function validateTransactionCreate(body) {
  const accountId = parsePositiveInt(body.account_id, "Hamyon (account_id)");

  const type = typeof body.type === "string" ? body.type.trim() : "";
  if (!TRANSACTION_TYPES.includes(type)) {
    throw new HttpError("Tranzaksiya turi faqat income yoki expense bo'lishi kerak", 400);
  }

  const category = typeof body.category === "string" ? body.category.trim() : "";
  if (category.length < 2 || category.length > 40) {
    throw new HttpError("Kategoriya 2 dan 40 tagacha belgidan iborat bo'lishi kerak", 400);
  }

  const amount = parsePositiveNumber(body.amount, "Summa");
  const description =
    typeof body.description === "string" ? body.description.trim().slice(0, 200) : "";
  const occurredAt = normalizeDate(body.occurred_at);
  const location = validateLocationFields(body);

  return { accountId, type, category, amount, description, occurredAt, ...location };
}

export function validateTransactionUpdate(body, existing) {
  const accountId =
    body.account_id !== undefined
      ? parsePositiveInt(body.account_id, "Hamyon (account_id)")
      : existing.account_id;

  const type =
    body.type !== undefined
      ? typeof body.type === "string"
        ? body.type.trim()
        : ""
      : existing.type;
  if (!TRANSACTION_TYPES.includes(type)) {
    throw new HttpError("Tranzaksiya turi faqat income yoki expense bo'lishi kerak", 400);
  }

  const category =
    body.category !== undefined
      ? typeof body.category === "string"
        ? body.category.trim()
        : ""
      : existing.category;
  if (category.length < 2 || category.length > 40) {
    throw new HttpError("Kategoriya 2 dan 40 tagacha belgidan iborat bo'lishi kerak", 400);
  }

  const amount =
    body.amount !== undefined
      ? parsePositiveNumber(body.amount, "Summa")
      : Number(existing.amount);

  const description =
    body.description !== undefined
      ? typeof body.description === "string"
        ? body.description.trim().slice(0, 200)
        : ""
      : existing.description;

  const occurredAt =
    body.occurred_at !== undefined
      ? normalizeDate(body.occurred_at)
      : String(existing.occurred_at).slice(0, 10);

  const location = validateLocationFields(body, existing);

  return { accountId, type, category, amount, description, occurredAt, ...location };
}

export function validateTransferInput(body) {
  const fromAccountId = parsePositiveInt(body.from_account_id, "Manba hamyon");
  const toAccountId = parsePositiveInt(body.to_account_id, "Maqsad hamyon");

  if (fromAccountId === toAccountId) {
    throw new HttpError("Manba va maqsad hamyon bir xil bo'lishi mumkin emas", 400);
  }

  const amount = parsePositiveNumber(body.amount, "O'tkazma summasi");
  const description =
    typeof body.description === "string" && body.description.trim()
      ? body.description.trim().slice(0, 200)
      : "Hamyonlararo o'tkazma";
  const occurredAt = normalizeDate(body.occurred_at);

  return { fromAccountId, toAccountId, amount, description, occurredAt };
}


export function validateGoalCreate(body) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (title.length < 2 || title.length > 80) {
    throw new HttpError("Maqsad nomi 2 dan 80 tagacha belgidan iborat bo'lishi kerak", 400);
  }

  const targetAmount = parsePositiveNumber(body.target_amount, "Maqsad summasi");
  const savedAmount = parseNonNegativeNumber(body.saved_amount, "Boshlang'ich jamg'arma");

  let deadline = null;
  if (body.deadline !== undefined && body.deadline !== null && body.deadline !== "") {
    deadline = normalizeDate(body.deadline);
  }

  const color =
    typeof body.color === "string" && HEX_COLOR_RE.test(body.color.trim())
      ? body.color.trim()
      : "#10b981";

  return { title, targetAmount, savedAmount, deadline, color };
}

export function validateGoalContribute(body) {
  const accountId = parsePositiveInt(body.account_id, "Hamyon (account_id)");
  const amount = parsePositiveNumber(body.amount, "Ajratiladigan summa");
  return { accountId, amount };
}

export function validateMobilePay(body) {
  const accountId = parsePositiveInt(body.account_id, "To'lov kartasi/hamyoni");
  const merchant = typeof body.merchant === "string" ? body.merchant.trim() : "";
  if (merchant.length < 2 || merchant.length > 80) {
    throw new HttpError("Savdo nuqtasi (merchant) nomi kamida 2 ta belgi bo'lishi kerak", 400);
  }

  const amount = parsePositiveNumber(body.amount, "To'lov summasi");
  const category =
    typeof body.category === "string" && body.category.trim().length >= 2
      ? body.category.trim().slice(0, 40)
      : "Xarid (FinFlow Pay)";
  const paymentMethod =
    body.payment_method === "QR" ? "QR" : "NFC";
  const pin = typeof body.pin === "string" ? body.pin.trim() : "";
  if (pin.length < 4) {
    throw new HttpError("To'lovni tasdiqlash uchun xavfsizlik paroli/PIN ni kiriting", 400);
  }

  const location = validateLocationFields({
    location_name: body.location_name || merchant,
    latitude: body.latitude,
    longitude: body.longitude,
  });

  return { accountId, merchant, amount, category, paymentMethod, pin, ...location };
}
