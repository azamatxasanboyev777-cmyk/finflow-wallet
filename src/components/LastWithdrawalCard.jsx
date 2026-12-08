import { Calendar, ExternalLink, MapPin, Navigation, Pencil, Wallet } from "lucide-react";
import { formatMoney } from "../utils/format";

export default function LastWithdrawalCard({ lastWithdrawal, onEditTx, onOpenNewTx }) {
  return (
    <section className="panel location-card" style={{ marginBottom: 26 }}>
      <div className="location-header">
        <div>
          <div className="location-pill">
            <MapPin size={14} />
            <span>Oxirgi marta pul yechilgan joy</span>
          </div>
          <h2 className="section-title" style={{ marginTop: 8 }}>
            {lastWithdrawal
              ? lastWithdrawal.location_name || "Manzil ko'rsatilmagan"
              : "Hozircha chiqim operatsiyalari yo'q"}
          </h2>
        </div>

        {lastWithdrawal && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onEditTx(lastWithdrawal)}
            >
              <Pencil size={14} />
              Joylashuvni tahrirlash
            </button>
            {lastWithdrawal.map_url && (
              <a
                className="btn btn-primary btn-sm"
                href={lastWithdrawal.map_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: "none" }}
              >
                <ExternalLink size={14} />
                Google Maps'da ochish
              </a>
            )}
          </div>
        )}
      </div>

      {!lastWithdrawal ? (
        <div className="location-empty">
          <p style={{ margin: "0 0 12px", color: "var(--text-muted)" }}>
            Chiqim tranzaksiyasini joylashuvi bilan kiritsangiz, oxirgi marta qayerda pul
            yechilgani va xaritadagi nuqtasi shu yerda ko‘rinadi.
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenNewTx}>
            Chiqim qo‘shish
          </button>
        </div>
      ) : (
        <div className="location-grid">
          <div className="location-details">
            <div className="location-amount">-{formatMoney(lastWithdrawal.amount)}</div>

            <div className="location-meta-list">
              <div className="location-meta-item">
                <Wallet size={15} color="var(--emerald)" />
                <span>
                  Hamyon: <strong>{lastWithdrawal.account_name}</strong>
                </span>
              </div>
              <div className="location-meta-item">
                <Calendar size={15} color="var(--blue)" />
                <span>
                  Sana: <strong>{lastWithdrawal.occurred_at}</strong> ·{" "}
                  <span className="badge badge-expense">{lastWithdrawal.category}</span>
                </span>
              </div>
              {lastWithdrawal.description && (
                <div className="location-meta-item">
                  <span style={{ color: "var(--text-muted)" }}>
                    Izoh: {lastWithdrawal.description}
                  </span>
                </div>
              )}
              {lastWithdrawal.latitude !== null && lastWithdrawal.longitude !== null && (
                <div className="location-meta-item">
                  <Navigation size={15} color="var(--emerald)" />
                  <span>
                    Koordinata:{" "}
                    <code>
                      {lastWithdrawal.latitude}, {lastWithdrawal.longitude}
                    </code>
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="location-map-wrap">
            {lastWithdrawal.embed_url ? (
              <iframe
                title="Oxirgi pul yechilgan joy xaritasi"
                className="map-frame"
                src={lastWithdrawal.embed_url}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="map-placeholder">
                <MapPin size={28} color="var(--text-muted)" />
                <p>
                  Bu tranzaksiyada GPS koordinata kiritilmagan. Tahrirlash orqali koordinata
                  qo‘shsangiz xarita shu yerda ko‘rinadi.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
