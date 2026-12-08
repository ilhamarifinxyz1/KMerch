import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Clock, ShieldCheck, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { createOrder, fetchStoreInfo } from '../lib/api';
import { formatAge, formatRupiah } from '../lib/format';
import { openMidtransSnap } from '../lib/midtrans';
import type { StoreInfo } from '../types/kmerch';

const DEFAULT_PICKUP_TIMES = [
  '09:00 WIB',
  '10:00 WIB',
  '11:00 WIB',
  '12:00 WIB',
  '13:00 WIB',
  '14:00 WIB',
  '15:00 WIB',
  '16:00 WIB',
  '17:00 WIB',
  '18:00 WIB',
];

function toDateInputValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getAvailableTimesForDate(dateStr: string, allTimes: string[]): string[] {
  const now = new Date();
  const todayStr = toDateInputValue(now);
  if (dateStr !== todayStr) return allTimes;

  // Enforce at least 1-hour buffer from current time for same-day pickup
  const minHour = now.getHours() + (now.getMinutes() > 0 ? 2 : 1);
  return allTimes.filter((t) => {
    const hour = parseInt(t.split(':')[0], 10);
    return hour >= minHour;
  });
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const { items, totalIDR, removeCat, clearCart } = useCart();

  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const allTimes = storeInfo?.pickup_times?.length
    ? storeInfo.pickup_times
    : DEFAULT_PICKUP_TIMES;

  const { minDate, maxDate } = useMemo(() => {
    const now = new Date();
    const todayStr = toDateInputValue(now);
    const todaySlots = getAvailableTimesForDate(todayStr, DEFAULT_PICKUP_TIMES);

    const start = new Date(now);
    if (todaySlots.length === 0) {
      start.setDate(start.getDate() + 1);
    }
    const end = new Date(now);
    end.setDate(end.getDate() + 7);

    return {
      minDate: toDateInputValue(start),
      maxDate: toDateInputValue(end),
    };
  }, []);

  const [customerName, setCustomerName] = useState('');
  const [customerWhatsApp, setCustomerWhatsApp] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [pickupDate, setPickupDate] = useState(minDate);
  const [pickupTime, setPickupTime] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStoreInfo()
      .then(setStoreInfo)
      .catch(() => {});
  }, []);

  const availableTimes = useMemo(
    () => getAvailableTimesForDate(pickupDate, allTimes),
    [pickupDate, allTimes]
  );

  // Auto-select first valid pickup time whenever date changes
  useEffect(() => {
    if (availableTimes.length > 0 && !availableTimes.includes(pickupTime)) {
      setPickupTime(availableTimes[0]);
    } else if (availableTimes.length === 0) {
      setPickupTime('');
    }
  }, [availableTimes, pickupTime]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    setSubmitting(true);
    setError(null);

    try {
      const order = await createOrder({
        cat_ids: items.map((it) => it.id),
        customer_name: customerName.trim(),
        customer_whatsapp: customerWhatsApp.trim(),
        customer_email: customerEmail.trim() || undefined,
        pickup_date: pickupDate,
        pickup_time: pickupTime,
        notes: notes.trim() || undefined,
      });

      clearCart();
      try {
        localStorage.setItem('kmerch_last_order_code', order.order_code);
      } catch {
        // ignore
      }

      if (order.payment_mode === 'midtrans' && order.midtrans_snap_token) {
        await openMidtransSnap(order.midtrans_snap_token, order.midtrans_redirect_url, {
          onSuccess: () => navigate(`/orders/${order.order_code}`),
          onPending: () => navigate(`/orders/${order.order_code}`),
          onError: () => navigate(`/orders/${order.order_code}`),
          onClose: () => navigate(`/orders/${order.order_code}`),
        });
      } else {
        navigate(`/orders/${order.order_code}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-16 text-center sm:px-8">
        <div className="rounded-2xl bg-white p-10 shadow-[var(--shadow-kmerch-card)]">
          <h1 className="font-display text-2xl font-extrabold text-charcoal">
            Keranjang Belanja Kosong
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Pilih kucing favoritmu dari katalog KMerch terlebih dahulu sebelum checkout.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center rounded-[10px] bg-terracotta px-6 py-3 font-display text-sm font-semibold text-white hover:bg-terracotta-hover"
          >
            Jelajahi Katalog Kucing
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left: Checkout Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl bg-white p-6 shadow-[var(--shadow-kmerch-card)] sm:p-8 lg:col-span-7"
        >
          <div>
            <h1 className="font-display text-2xl font-extrabold text-charcoal">Checkout</h1>
            <p className="mt-1 text-sm text-text-muted">
              Isi data penerima dan jadwal pengambilan kucing di toko KMerch.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-terracotta/40 bg-[#FFF5F3] p-4 text-sm text-terracotta">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-charcoal">
                Nama Lengkap *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Ilham Arifin"
                className="w-full rounded-[10px] border border-border-warm bg-surface-muted px-4 py-3 text-sm text-charcoal placeholder:text-text-muted focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-charcoal">
                Nomor WhatsApp Aktif *
              </label>
              <input
                type="tel"
                required
                value={customerWhatsApp}
                onChange={(e) => setCustomerWhatsApp(e.target.value)}
                placeholder="Contoh: 0812-9876-5432"
                className="w-full rounded-[10px] border border-border-warm bg-surface-muted px-4 py-3 text-sm text-charcoal placeholder:text-text-muted focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-charcoal">
                Email (Opsional)
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Contoh: nama@email.com"
                className="w-full rounded-[10px] border border-border-warm bg-surface-muted px-4 py-3 text-sm text-charcoal placeholder:text-text-muted focus:border-terracotta focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-charcoal">
                  Tanggal Pengambilan *
                </label>
                <input
                  type="date"
                  required
                  min={minDate}
                  max={maxDate}
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="w-full rounded-[10px] border border-border-warm bg-surface-muted px-4 py-3 text-sm text-charcoal focus:border-terracotta focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-charcoal">
                  Jam Pengambilan *
                </label>
                <select
                  required
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="w-full rounded-[10px] border border-border-warm bg-surface-muted px-4 py-3 text-sm text-charcoal focus:border-terracotta focus:outline-none"
                >
                  {availableTimes.length === 0 ? (
                    <option value="">Tidak ada jam tersedia hari ini</option>
                  ) : (
                    availableTimes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-charcoal">
                Catatan Tambahan (Opsional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: Bawa pet carrier sendiri"
                className="w-full rounded-[10px] border border-border-warm bg-surface-muted px-4 py-3 text-sm text-charcoal placeholder:text-text-muted focus:border-terracotta focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !pickupTime}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-terracotta px-6 py-3.5 font-display text-sm font-semibold text-white transition-colors hover:bg-terracotta-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {submitting ? 'Memproses Pesanan...' : 'Bayar Sekarang via Midtrans Snap'}
          </button>
        </form>

        {/* Right: Cart Summary & Booking Lock Info */}
        <aside className="space-y-5 rounded-2xl bg-white p-6 shadow-[var(--shadow-kmerch-card)] sm:p-7 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-charcoal">
            Ringkasan Keranjang ({items.length} Kucing)
          </h2>

          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-surface-muted p-3"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.primary_photo_url}
                    alt={item.name}
                    className="h-14 w-14 rounded-lg object-cover"
                  />
                  <div>
                    <Link
                      to={`/cats/${item.slug}`}
                      className="font-display text-sm font-bold text-charcoal hover:text-terracotta"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-text-muted">
                      {item.breed} • {item.gender} • {formatAge(item.age_months)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-sm font-bold text-terracotta">
                    {formatRupiah(item.price_idr)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCat(item.id)}
                    title="Hapus dari keranjang"
                    className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-white hover:text-terracotta"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-status-reserved-bg p-4">
            <p className="flex items-center gap-1.5 font-display text-xs font-bold text-status-reserved-text">
              <Clock className="h-4 w-4" />
              Booking Lock 30 Menit
            </p>
            <p className="mt-1 text-xs leading-relaxed text-charcoal">
              Saat klik Bayar, kucing dikunci khusus untukmu selama 30 menit agar tidak dibeli orang
              lain. Jika melewati batas waktu, kucing otomatis tersedia kembali.
            </p>
          </div>

          {storeInfo && (
            <div className="rounded-xl border border-border-warm bg-surface-muted/60 p-4 text-xs text-charcoal">
              <p className="font-display font-bold">Lokasi Ambil di Toko:</p>
              <p className="mt-0.5 text-text-muted">
                {storeInfo.store_name} — {storeInfo.address}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-border-warm pt-4">
            <span className="font-display text-base font-bold text-charcoal">Total Pembayaran</span>
            <span className="font-display text-2xl font-extrabold text-terracotta">
              {formatRupiah(totalIDR)}
            </span>
          </div>
        </aside>
      </div>
    </main>
  );
}
