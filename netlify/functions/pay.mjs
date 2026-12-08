import { resolveRequestUserId, verifyPassword } from "../../server/auth.mjs";
import { formatTransaction, getDb } from "../../server/db.mjs";
import { HttpError, handleRouteError, json, readJsonBody } from "../../server/http.mjs";
import { validateMobilePay } from "../../server/validation.mjs";

export default async (req) => {
  if (req.method !== "POST") {
    return json({ error: "Faqat POST metodi ruxsat etilgan" }, 405);
  }

  try {
    const userId = resolveRequestUserId(req);
    const body = await readJsonBody(req);
    const data = validateMobilePay(body);

    const db = getDb();
    const client = await db.pool.connect();

    try {
      await client.query("BEGIN");

      // 1. Verify user's security PIN/password (Apple Pay Passcode/Biometric step)
      const userRes = await client.query(
        `SELECT id, full_name, pin_hash, pin_salt FROM users WHERE id = $1`,
        [userId]
      );
      if (userRes.rowCount === 0) {
        throw new HttpError("Foydalanuvchi topilmadi", 404);
      }
      const user = userRes.rows[0];
      if (!verifyPassword(data.pin, user.pin_salt, user.pin_hash)) {
        throw new HttpError("To'lovni tasdiqlash kodi (parol/PIN) noto'g'ri", 401);
      }

      // 2. Lock wallet and enforce non-negative balance rule
      const accRes = await client.query(
        `SELECT id, name, type, balance FROM accounts WHERE id = $1 AND user_id = $2 FOR UPDATE`,
        [data.accountId, userId]
      );
      if (accRes.rowCount === 0) {
        throw new HttpError("Tanlangan hamyon topilmadi", 404);
      }
      const acc = accRes.rows[0];
      const currentBalance = Number(acc.balance);
      if (currentBalance < data.amount) {
        throw new HttpError(
          `Mablag' yetarli emas. Mavjud balans: ${currentBalance.toLocaleString("uz-UZ")} so'm`,
          409
        );
      }

      const nextBalance = Math.round((currentBalance - data.amount) * 100) / 100;
      await client.query(`UPDATE accounts SET balance = $1 WHERE id = $2`, [
        nextBalance,
        data.accountId,
      ]);

      const txRes = await client.query(
        `INSERT INTO transactions (account_id, type, category, amount, description, location_name, latitude, longitude, occurred_at)
         VALUES ($1, 'expense', $2, $3, $4, $5, $6, $7, CURRENT_DATE)
         RETURNING *`,
        [
          data.accountId,
          data.category,
          data.amount,
          `FinFlow Pay (${data.paymentMethod}): ${data.merchant}`,
          data.locationName,
          data.latitude,
          data.longitude,
        ]
      );

      await client.query("COMMIT");
      return json(
        {
          paid: true,
          receipt_id: `FFP-${txRes.rows[0].id}-${Date.now().toString().slice(-4)}`,
          payment: formatTransaction({
            ...txRes.rows[0],
            account_name: acc.name,
            account_type: acc.type,
          }),
          account_balance: nextBalance,
        },
        201
      );
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    return handleRouteError(err);
  }
};

export const config = {
  path: "/api/pay",
};
