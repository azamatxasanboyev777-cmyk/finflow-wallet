import { Calendar, CheckCircle2, PiggyBank, Plus, Trash2 } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "../components/StateViews";
import { formatMoney } from "../utils/format";

export default function GoalsPage({
  goals,
  summary,
  loading,
  error,
  onRetry,
  onOpenNewGoal,
  onContributeGoal,
  onDeleteGoal,
}) {
  if (loading) return <LoadingState count={2} />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Maqsadli jamg‘armalar</h1>
          <p className="page-subtitle">
            Katta xaridlar uchun maqsad belgilang va hamyonlaringizdan mablag‘ ajratib boring
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenNewGoal}>
          <Plus size={16} />
          Yangi maqsad
        </button>
      </div>

      <section className="stats-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <div className="stat-card hero">
          <div className="stat-label">
            <span>Jami yig‘ilgan</span>
            <PiggyBank size={16} color="#10b981" />
          </div>
          <div className="stat-value amount-income">{formatMoney(summary.total_saved)}</div>
          <div className="stat-meta">{summary.count} ta faol maqsad</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>Umumiy maqsad</span>
          </div>
          <div className="stat-value">{formatMoney(summary.total_target)}</div>
          <div className="stat-meta">Barcha maqsadlar yig‘indisi</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>Qolgan summa</span>
          </div>
          <div className="stat-value">
            {formatMoney(Math.max(summary.total_target - summary.total_saved, 0))}
          </div>
          <div className="stat-meta">Maqsadlarga yetish uchun</div>
        </div>
      </section>

      {goals.length === 0 ? (
        <EmptyState
          title="Hozircha maqsadlar yo‘q"
          description="Masalan: Noutbuk, sayohat yoki zaxira fondi uchun birinchi maqsadingizni yarating."
          actionLabel="Yangi maqsad yaratish"
          onAction={onOpenNewGoal}
        />
      ) : (
        <div className="wallets-grid">
          {goals.map((goal) => (
            <article key={goal.id} className="wallet-card">
              <div className="wallet-top">
                <div className="wallet-title-wrap">
                  <span className="wallet-dot" style={{ background: goal.color }} />
                  <div>
                    <h3 className="wallet-name">{goal.title}</h3>
                    <span className="wallet-type">
                      {goal.deadline ? (
                        <>
                          <Calendar size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                          Muddat: {goal.deadline}
                        </>
                      ) : (
                        "Muddatsiz maqsad"
                      )}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => onDeleteGoal(goal)}
                  aria-label="Maqsadni o'chirish"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div>
                <div className="wallet-balance">{formatMoney(goal.saved_amount)}</div>
                <div className="stat-meta">Maqsad: {formatMoney(goal.target_amount)}</div>
              </div>

              <div className="progress-wrap">
                <div className="progress-labels">
                  <span>Bajarildi: {goal.progress_pct}%</span>
                  <span>Qoldi: {formatMoney(goal.remaining_amount)}</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${goal.progress_pct}%`, background: goal.color }}
                  />
                </div>
              </div>

              {goal.completed ? (
                <div className="badge badge-income" style={{ alignSelf: "flex-start" }}>
                  <CheckCircle2 size={14} />
                  Maqsadga erishildi!
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onContributeGoal(goal)}
                >
                  <Plus size={14} />
                  Pul ajratish
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
