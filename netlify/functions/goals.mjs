import { resolveRequestUserId } from "../../server/auth.mjs";
import { formatGoal, formatTransaction, getDb } from "../../server/db.mjs";
import {
  HttpError,
  handleRouteError,
  json,
  parsePositiveInt,
  readJsonBody,
} from "../../server/http.mjs";
import { validateGoalContribute, validateGoalCreate } from "../../server/validation.mjs";

export default async (req, context) => {
  try {
    const userId = resolveRequestUserId(req);
    const db = getDb();
    const pool = db.pool;
    const rawId = context.params?.id;
    const url = new URL(req.url);
    const isContribute = url.pathname.endsWith("/contribute");

    if (req.method === "GET") {
      const { rows } = await pool.query(
        `SELECT * FROM savings_goals WHERE user_id = $1 ORDER BY id ASC`,
        [userId]
      );
      const goals = rows.map(formatGoal);
      const totalSaved = goals.reduce((s, g) => s + g.saved_amount, 0);
      const totalTarget = goals.reduce((s, g) => s + g.target_amount, 0);
      return json({
        goals,
        summary: {
          count: goals.length,
          total_saved: Math.round(totalSaved * 100) / 100,
          total_target: Math.round(totalTarget * 100) / 100,
        },
      });
    }

    if (req.method === "POST" && isContribute) {
      const id = parsePositiveInt(rawId, "Maqsad ID");
      const body = await readJsonBody(req);
      const data = validateGoalContribute(body);

      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const goalRes = await client.query(
          `SELECT * FROM savings_goals WHERE id = $1 AND user_id = $2 FOR UPDATE`,
          [id, userId]
        );
        if (goalRes.rowCount === 0) {
          throw new HttpError("Jamg'arma maqsadi topilmadi", 404);
        }
        const goal = goalRes.rows[0];

        const accRes = await client.query(
          `SELECT id, name, balance FROM accounts WHERE id = $1 AND user_id = $2 FOR UPDATE`,
          [data.accountId, userId]
        );
        if (accRes.rowCount === 0) {
          throw new HttpError("Tanlangan hamyon topilmadi", 404);
        }
        const acc = accRes.rows[0];
        const currentBalance = Number(acc.balance);
        if (currentBalance < data.amount) {
          throw new HttpError(
            `Hamyon balansi yetarli emas. Mavjud balans: ${currentBalance.toLocaleString("uz-UZ")} so'm`,
            409
          );
        }

        const nextBalance = Math.round((currentBalance - data.amount) * 100) / 100;
        const nextSaved = Math.round((Number(goal.saved_amount) + data.amount) * 100) / 100;

        await client.query(`UPDATE accounts SET balance = $1 WHERE id = $2`, [
          nextBalance,
          data.accountId,
        ]);
        const updatedGoalRes = await client.query(
          `UPDATE savings_goals SET saved_amount = $1 WHERE id = $2 RETURNING *`,
          [nextSaved, id]
        );

        const txRes = await client.query(
          `INSERT INTO transactions (account_id, type, category, amount, description, location_name, occurred_at)
           VALUES ($1, 'expense', 'Jamg''arma', $2, $3, 'FinFlow Jamg''arma', CURRENT_DATE)
           RETURNING *`,
          [data.accountId, data.amount, `${goal.title} maqsadiga ajratildi`]
        );

        await client.query("COMMIT");
        return json(
          {
            goal: formatGoal(updatedGoalRes.rows[0]),
            transaction: formatTransaction({ ...txRes.rows[0], account_name: acc.name }),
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
    }

    if (req.method === "POST") {
      const body = await readJsonBody(req);
      const data = validateGoalCreate(body);
      const { rows } = await pool.query(
        `INSERT INTO savings_goals (user_id, title, target_amount, saved_amount, deadline, color)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [userId, data.title, data.targetAmount, data.savedAmount, data.deadline, data.color]
      );
      return json({ goal: formatGoal(rows[0]) }, 201);
    }

    if (req.method === "DELETE") {
      if (rawId === undefined) {
        throw new HttpError("O'chirish uchun maqsad ID ko'rsatilishi shart", 400);
      }
      const id = parsePositiveInt(rawId, "Maqsad ID");
      const { rowCount } = await pool.query(
        `DELETE FROM savings_goals WHERE id = $1 AND user_id = $2`,
        [id, userId]
      );
      if (rowCount === 0) {
        throw new HttpError("Jamg'arma maqsadi topilmadi", 404);
      }
      return json({ deleted: true, id });
    }

    return json({ error: "Metod qo'llab-quvvatlanmaydi" }, 405);
  } catch (err) {
    return handleRouteError(err);
  }
};

export const config = {
  path: ["/api/goals", "/api/goals/:id", "/api/goals/:id/contribute"],
};
