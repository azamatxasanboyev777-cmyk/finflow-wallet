import assert from "node:assert/strict";
import test from "node:test";
import { buildMapLinks } from "../server/db.mjs";
import { HttpError, parsePositiveInt } from "../server/http.mjs";
import {
  normalizeUzPhone,
  validateAccountCreate,
  validateAccountUpdate,
  validateAuthInput,
  validateGoalContribute,
  validateGoalCreate,
  validateMobilePay,
  validateTransactionCreate,
  validateTransferInput,
} from "../server/validation.mjs";

test("parsePositiveInt rejects invalid IDs", () => {
  assert.equal(parsePositiveInt("12"), 12);
  assert.throws(() => parsePositiveInt("0"), HttpError);
  assert.throws(() => parsePositiveInt("-5"), HttpError);
  assert.throws(() => parsePositiveInt("abc"), HttpError);
});

test("normalizeUzPhone formats 9-digit and +998 numbers and rejects invalid ones", () => {
  assert.equal(normalizeUzPhone("90 123 45 67"), "+998901234567");
  assert.equal(normalizeUzPhone("+998 (91) 555-44-33"), "+998915554433");
  assert.throws(() => normalizeUzPhone("12345"), HttpError);
});

test("validateAuthInput validates full name, phone, PIN, and security consent", () => {
  const reg = validateAuthInput({
    mode: "register",
    full_name: "Azamat Hasanboyev",
    phone: "+998 90 123 45 67",
    pin: "1234",
    accepted_terms: true,
  });
  assert.equal(reg.phone, "+998901234567");
  assert.equal(reg.fullName, "Azamat Hasanboyev");

  assert.throws(
    () =>
      validateAuthInput({
        mode: "register",
        full_name: "Az",
        phone: "+998901234567",
        pin: "1234",
        accepted_terms: true,
      }),
    HttpError
  );
  assert.throws(
    () =>
      validateAuthInput({
        mode: "register",
        full_name: "Azamat",
        phone: "+998901234567",
        pin: "12",
        accepted_terms: true,
      }),
    HttpError
  );
  assert.throws(
    () =>
      validateAuthInput({
        mode: "register",
        full_name: "Azamat",
        phone: "+998901234567",
        pin: "1234",
        accepted_terms: false,
      }),
    HttpError
  );
});

test("validateAccountCreate enforces valid name, type, and non-negative balance", () => {
  const acc = validateAccountCreate({
    name: "Humo Karta",
    type: "card",
    balance: 250000,
    monthly_limit: 1000000,
  });
  assert.equal(acc.name, "Humo Karta");
  assert.equal(acc.balance, 250000);

  assert.throws(
    () => validateAccountCreate({ name: "A", type: "card", balance: 100 }),
    HttpError
  );
  assert.throws(
    () => validateAccountCreate({ name: "Karta", type: "crypto", balance: 100 }),
    HttpError
  );
  assert.throws(
    () => validateAccountCreate({ name: "Karta", type: "card", balance: -50 }),
    HttpError
  );
});

test("validateAccountUpdate requires at least one valid field", () => {
  assert.throws(() => validateAccountUpdate({}), HttpError);
  const res = validateAccountUpdate({ monthly_limit: 500000 });
  assert.equal(res.monthlyLimit, 500000);
});

test("validateTransactionCreate requires positive amount and valid type", () => {
  const tx = validateTransactionCreate({
    account_id: 1,
    type: "expense",
    category: "Transport",
    amount: 15000,
    occurred_at: "2026-11-27",
  });
  assert.equal(tx.amount, 15000);

  assert.throws(
    () =>
      validateTransactionCreate({
        account_id: 1,
        type: "expense",
        category: "Transport",
        amount: 0,
      }),
    HttpError
  );
  assert.throws(
    () =>
      validateTransactionCreate({
        account_id: 1,
        type: "refund",
        category: "Transport",
        amount: 1000,
      }),
    HttpError
  );
});

test("validateTransferInput forbids same-account transfers", () => {
  assert.throws(
    () =>
      validateTransferInput({
        from_account_id: 2,
        to_account_id: 2,
        amount: 50000,
      }),
    (err) => err instanceof HttpError && err.status === 400
  );

  const valid = validateTransferInput({
    from_account_id: 1,
    to_account_id: 2,
    amount: 50000,
  });
  assert.equal(valid.fromAccountId, 1);
  assert.equal(valid.toAccountId, 2);
});


test("validateTransactionCreate validates optional location coordinates", () => {
  const tx = validateTransactionCreate({
    account_id: 1,
    type: "expense",
    category: "Oziq-ovqat",
    amount: 45000,
    location_name: "Korzinka Chilonzor",
    latitude: 41.2858,
    longitude: 69.2036,
  });
  assert.equal(tx.locationName, "Korzinka Chilonzor");
  assert.equal(tx.latitude, 41.2858);
  assert.equal(tx.longitude, 69.2036);

  assert.throws(
    () =>
      validateTransactionCreate({
        account_id: 1,
        type: "expense",
        category: "Oziq-ovqat",
        amount: 45000,
        latitude: 41.2858,
      }),
    HttpError
  );

  assert.throws(
    () =>
      validateTransactionCreate({
        account_id: 1,
        type: "expense",
        category: "Oziq-ovqat",
        amount: 45000,
        latitude: 120,
        longitude: 69.2,
      }),
    HttpError
  );
});

test("buildMapLinks generates Google Maps and OpenStreetMap embed URLs", () => {
  const withCoords = buildMapLinks("Tashkent City", 41.3167, 69.2484);
  assert.equal(withCoords.map_url, "https://www.google.com/maps?q=41.3167,69.2484");
  assert.ok(withCoords.embed_url.includes("openstreetmap.org/export/embed.html"));

  const nameOnly = buildMapLinks("Chorsu bozori", null, null);
  assert.ok(nameOnly.map_url.includes("Chorsu"));
  assert.equal(nameOnly.embed_url, null);
});


test("validateGoalCreate and validateGoalContribute enforce positive amounts", () => {
  const goal = validateGoalCreate({
    title: "Noutbuk uchun",
    target_amount: 12000000,
    saved_amount: 500000,
  });
  assert.equal(goal.title, "Noutbuk uchun");
  assert.equal(goal.targetAmount, 12000000);

  assert.throws(
    () => validateGoalCreate({ title: "A", target_amount: 1000 }),
    HttpError
  );
  assert.throws(
    () => validateGoalContribute({ account_id: 1, amount: 0 }),
    HttpError
  );
});

test("validateMobilePay requires merchant, amount, account, and security PIN", () => {
  const pay = validateMobilePay({
    account_id: 1,
    merchant: "Korzinka",
    amount: 85000,
    payment_method: "NFC",
    pin: "1234",
    latitude: 41.2858,
    longitude: 69.2036,
  });
  assert.equal(pay.merchant, "Korzinka");
  assert.equal(pay.paymentMethod, "NFC");
  assert.equal(pay.locationName, "Korzinka");

  assert.throws(
    () =>
      validateMobilePay({
        account_id: 1,
        merchant: "Korzinka",
        amount: 85000,
        pin: "12",
      }),
    HttpError
  );
});
