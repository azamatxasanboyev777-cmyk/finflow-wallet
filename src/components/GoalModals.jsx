import { useState } from "react";
import { X } from "lucide-react";
import { ACCOUNT_COLORS, formatMoney } from "../utils/format";

export function CreateGoalModal({ onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [savedAmount, setSavedAmount] = useState("0");
  const [deadline, setDeadline] = useState("");
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const numTarget = Number(targetAmount);
    const numSaved = Number(savedAmount || 0);
    if (title.trim().length < 2) {
      setError("Maqsad nomi kamida 2 ta belgidan iborat bo'lishi kerak.");
      return;
    }
    if (!Number.isFinite(numTarget) || numTarget <= 0) {
      setError("Maqsad summasi 0 dan katta bo'lishi kerak.");
      return;
    }
    if (!Number.isFinite(numSaved) || numSaved < 0) {
      setError("Boshlang'ich summa manfiy bo'lishi mumkin emas.");
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        title: title.trim(),
        target_amount: numTarget,
        saved_amount: numSaved,
        deadline: deadline || null,
        color,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Yangi maqsadli jamg'arma</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Yopish">
            <X size={16} />
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          {error && <div className="alert-error">{error}</div>}

          <div className="field">
            <label htmlFor="goal-title">Maqsad nomi</label>
            <input
              id="goal-title"
              className="input"
              placeholder="Masalan: Noutbuk uchun, Sayohat fondi"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="goal-target">Kerakli summa (so'm)</label>
            <input
              id="goal-target"
              className="input"
              type="number"
              min="1"
              step="any"
              placeholder="10000000"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="goal-saved">Boshlang'ich yig'ilgan summa (so'm)</label>
            <input
              id="goal-saved"
              className="input"
              type="number"
              min="0"
              step="any"
              value={savedAmount}
              onChange={(e) => setSavedAmount(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="goal-deadline">Maqsad sanasi (ixtiyoriy)</label>
            <input
              id="goal-deadline"
              className="input"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Rang</label>
            <div className="chips">
              {ACCOUNT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "999px",
                    background: c,
                    border: color === c ? "3px solid #fff" : "2px solid transparent",
                    cursor: "pointer",
                  }}
                />
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Saqlanmoqda..." : "Maqsad yaratish"}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ContributeGoalModal({ goal, accounts, onClose, onContribute }) {
  const [accountId, setAccountId] = useState(String(accounts[0]?.id || ""));
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const numAmount = Number(amount);
    if (!accountId) {
      setError("Avval hamyon tanlang.");
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError("Summa 0 dan katta bo'lishi kerak.");
      return;
    }

    setSubmitting(true);
    try {
      await onContribute(goal.id, { account_id: Number(accountId), amount: numAmount });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">"{goal.title}" ga pul ajratish</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Yopish">
            <X size={16} />
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          {error && <div className="alert-error">{error}</div>}

          <div className="stat-meta" style={{ marginTop: 0 }}>
            Yig'ilgan: <strong>{formatMoney(goal.saved_amount)}</strong> /{" "}
            {formatMoney(goal.target_amount)} ({goal.progress_pct}%)
          </div>

          <div className="field">
            <label htmlFor="cg-account">Qaysi hamyondan ajratiladi</label>
            <select
              id="cg-account"
              className="select"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} — {formatMoney(acc.balance, acc.currency)}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="cg-amount">Summa (so'm)</label>
            <input
              id="cg-amount"
              className="input"
              type="number"
              min="1"
              step="any"
              placeholder="Masalan: 500000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Ajratilmoqda..." : "Jamg'armaga o'tkazish"}
          </button>
        </form>
      </div>
    </div>
  );
}
