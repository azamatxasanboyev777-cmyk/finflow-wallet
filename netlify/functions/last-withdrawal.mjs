import { resolveRequestUserId } from "../../server/auth.mjs";
import { formatTransaction, getDb } from "../../server/db.mjs";
import { handleRouteError, json } from "../../server/http.mjs";

export default async (req) => {
  if (req.method !== "GET") {
    return json({ error: "Faqat GET metodi ruxsat etilgan" }, 405);
  }

  try {
    const userId = resolveRequestUserId(req);
    const db = getDb();
    const { rows } = await db.pool.query(
      `
      SELECT
        t.id,
        t.account_id,
        a.name AS account_name,
        a.type AS account_type,
        t.type,
        t.category,
        t.amount,
        t.description,
        t.location_name,
        t.latitude,
        t.longitude,
        t.occurred_at,
        t.created_at
      FROM transactions t
      JOIN accounts a ON a.id = t.account_id
      WHERE a.user_id = $1
        AND t.type = 'expense'
      ORDER BY t.occurred_at DESC, t.id DESC
      LIMIT 1
      `,
      [userId]
    );

    const lastWithdrawal = rows[0] ? formatTransaction(rows[0]) : null;
    return json({ last_withdrawal: lastWithdrawal });
  } catch (err) {
    return handleRouteError(err);
  }
};

export const config = {
  path: "/api/last-withdrawal",
};
