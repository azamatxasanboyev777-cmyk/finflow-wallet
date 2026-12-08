import { useState } from "react";
import {
  CheckCircle2,
  Crosshair,
  Fingerprint,
  MapPin,
  Nfc,
  QrCode,
  Smartphone,
  Wifi,
  X,
} from "lucide-react";
import { formatMoney } from "../utils/format";

const QUICK_MERCHANTS = [
  {
    merchant: "Korzinka Supermarket",
    amount: 85000,
    category: "Oziq-ovqat",
    location_name: "Korzinka Chilonzor, Toshkent",
    latitude: 41.2858,
    longitude: 69.2036,
  },
  {
    merchant: "Tashkent City Coffee",
    amount: 42000,
    category: "Oziq-ovqat",
    location_name: "Tashkent City Park, Shayxontohur",
    latitude: 41.3167,
    longitude: 69.2484,
  },
  {
    merchant: "ATTO Metro Terminal",
    amount: 2000,
    category: "Transport",
    location_name: "Chilonzor Metro Bekati, Toshkent",
    latitude: 41.2747,
    longitude: 69.2044,
  },
  {
    merchant: "Yandex Go",
    amount: 24000,
    category: "Transport",
    location_name: "Amir Temur xiyoboni, Toshkent",
    latitude: 41.3111,
    longitude: 69.2797,
  },
];

function playSuccessChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // AudioContext optional
  }
}

export default function FinFlowPayModal({ accounts, user, onClose, onPay }) {
  const [accountId, setAccountId] = useState(String(accounts[0]?.id || ""));
  const [paymentMethod, setPaymentMethod] = useState("NFC");
  const [merchant, setMerchant] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Oziq-ovqat");
  const [locationName, setLocationName] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [pin, setPin] = useState("");
  const [locating, setLocating] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);

  const selectedAccount = accounts.find((a) => String(a.id) === String(accountId));

  function applyQuickPreset(preset) {
    setMerchant(preset.merchant);
    setAmount(String(preset.amount));
    setCategory(preset.category);
    setLocationName(preset.location_name);
    setLatitude(String(preset.latitude));
    setLongitude(String(preset.longitude));
    setError("");
  }

  function handleDetectGps() {
    setError("");
    if (!navigator.geolocation) {
      setError("Brauzeringiz GPS joylashuvni qo'llab-quvvatlamaydi.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(String(Math.round(pos.coords.latitude * 1000000) / 1000000));
        setLongitude(String(Math.round(pos.coords.longitude * 1000000) / 1000000));
        if (!locationName.trim()) {
          setLocationName(merchant.trim() || "Mobil to'lov GPS nuqtasi");
        }
        setLocating(false);
      },
      () => {
        setError("GPS ruxsati berilmadi. Pastdagi tezkor terminallardan foydalanishingiz mumkin.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!accountId) {
      setError("To'lov uchun karta yoki hamyon tanlang.");
      return;
    }
    if (merchant.trim().length < 2) {
      setError("Savdo nuqtasi nomini kiriting.");
      return;
    }
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError("To'lov summasi 0 dan katta bo'lishi kerak.");
      return;
    }
    if (pin.trim().length < 4) {
      setError("Tasdiqlash uchun hisob parolingiz/PIN ni kiriting.");
      return;
    }

    setProcessing(true);
    try {
      const res = await onPay({
        account_id: Number(accountId),
        payment_method: paymentMethod,
        merchant: merchant.trim(),
        amount: numAmount,
        category,
        location_name: locationName.trim() || merchant.trim(),
        latitude: latitude ? Number(latitude) : null,
        longitude: longitude ? Number(longitude) : null,
        pin: pin.trim(),
      });
      playSuccessChime();
      setReceipt(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card pay-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Smartphone size={18} color="var(--emerald)" />
            <h2 className="modal-title">FinFlow Pay — Telefon orqali to‘lov</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Yopish">
            <X size={16} />
          </button>
        </div>

        {receipt ? (
          <div className="pay-success-box">
            <div className="pay-success-ring">
              <CheckCircle2 size={46} color="#10b981" />
            </div>
            <h3>To‘lov muvaffaqiyatli amalga oshirildi!</h3>
            <div className="pay-success-amount">
              -{formatMoney(receipt.payment.amount)}
            </div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", margin: "6px 0 16px" }}>
              {receipt.payment.description} · {receipt.payment.location_name}
            </p>
            <div className="pay-receipt-meta">
              <div>
                <span>Chek ID:</span>
                <strong>{receipt.receipt_id}</strong>
              </div>
              <div>
                <span>Karta / Hamyon:</span>
                <strong>{receipt.payment.account_name}</strong>
              </div>
              <div>
                <span>Qolgan balans:</span>
                <strong>{formatMoney(receipt.account_balance)}</strong>
              </div>
            </div>
            <button type="button" className="btn btn-primary" style={{ width: "100%" }} onClick={onClose}>
              Tayyor
            </button>
          </div>
        ) : (
          <form className="form-grid" onSubmit={handleSubmit}>
            {error && <div className="alert-error">{error}</div>}

            {selectedAccount && (
              <div
                className="virtual-card"
                style={{
                  background: `linear-gradient(135deg, ${selectedAccount.color || "#10b981"}, #0f172a 85%)`,
                }}
              >
                <div className="virtual-card-top">
                  <span className="virtual-card-brand">FinFlow Pay</span>
                  <Wifi size={20} style={{ transform: "rotate(90deg)" }} />
                </div>
                <div className="virtual-card-balance">
                  {formatMoney(selectedAccount.balance, selectedAccount.currency)}
                </div>
                <div className="virtual-card-bottom">
                  <span>{selectedAccount.name}</span>
                  <span>{user?.full_name || "Tasdiqlangan karta"}</span>
                </div>
              </div>
            )}

            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${paymentMethod === "NFC" ? "active" : ""}`}
                onClick={() => setPaymentMethod("NFC")}
              >
                <Nfc size={14} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                NFC (Terminalga tekkizish)
              </button>
              <button
                type="button"
                className={`seg-btn ${paymentMethod === "QR" ? "active" : ""}`}
                onClick={() => setPaymentMethod("QR")}
              >
                <QrCode size={14} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                QR Kod to‘lov
              </button>
            </div>

            <div className="field">
              <label>Tezkor terminal / QR namunalari (1 bosishda to‘ldirish)</label>
              <div className="chips">
                {QUICK_MERCHANTS.map((item) => (
                  <button
                    key={item.merchant}
                    type="button"
                    className={`chip ${merchant === item.merchant ? "selected" : ""}`}
                    onClick={() => applyQuickPreset(item)}
                  >
                    {item.merchant} ({(item.amount / 1000).toLocaleString()}k)
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="pay-account">To‘lov kartasi / hamyoni</label>
              <select
                id="pay-account"
                className="select"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                required
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} — {formatMoney(acc.balance, acc.currency)}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 10 }}>
              <div className="field">
                <label htmlFor="pay-merchant">Savdo nuqtasi</label>
                <input
                  id="pay-merchant"
                  className="input"
                  placeholder="Masalan: Korzinka"
                  value={merchant}
                  onChange={(e) => setMerchant(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="pay-amount">Summa (so'm)</label>
                <input
                  id="pay-amount"
                  className="input"
                  type="number"
                  min="1"
                  step="any"
                  placeholder="85000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="pay-location">
                <MapPin size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                To‘lov joylashuvi (xaritaga tushadi)
              </label>
              <div className="gps-row">
                <input
                  id="pay-location"
                  className="input"
                  placeholder="Manzil yoki savdo markazi"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleDetectGps}
                  disabled={locating}
                >
                  <Crosshair size={14} />
                  {locating ? "..." : "GPS"}
                </button>
              </div>
            </div>

            <div className="field">
              <label htmlFor="pay-pin">
                <Fingerprint size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                Tasdiqlash paroli / PIN (demo hisob: 1234)
              </label>
              <input
                id="pay-pin"
                className="input"
                type="password"
                placeholder="Parolingizni kiriting"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary pay-submit-btn" disabled={processing}>
              <Nfc size={17} />
              {processing
                ? "Terminal bilan bog'lanmoqda..."
                : `${paymentMethod} orqali to'lash`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
