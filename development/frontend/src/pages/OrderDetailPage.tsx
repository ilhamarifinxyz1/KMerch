import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  MapPin,
  Printer,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { fetchOrderByCode, mockPayOrder } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { openMidtransSnap } from '../lib/midtrans';
import { saveOrderToHistory } from '../lib/orderHistory';
import type { Order, OrderStatus } from '../types/kmerch';

const ORDER_STATUS_META: Record<OrderStatus, { label: string; badgeClass: string }> = {
  PENDING_PAYMENT: {
    label: '⏳ Menunggu Pembayaran',
    badgeClass: 'bg-status-reserved-bg text-status-reserved-text',
  },
  PAID_READY_FOR_PICKUP: {
    label: '✓ DIBAYAR • SIAP DIAMBIL',
    badgeClass: 'bg-status-available-bg text-status-available-text',
  },
  COMPLETED: {
    label: '✓ SELESAI (SUDAH DIAMBIL)',
    badgeClass: 'bg-status-available-bg text-status-available-text',
  },
  EXPIRED: {
    label: 'Kedaluwarsa',
    badgeClass: 'bg-status-sold-bg text-status-sold-text',
  },
  CANCELLED: {
    label: 'Dibatalkan',
    badgeClass: 'bg-status-sold-bg text-status-sold-text',
  },
};

function formatRemainingTime(expiresAtIso: string): { text: string; expired: boolean } {
  const diffMs = new Date(expiresAtIso).getTime() - Date.now();
  if (diffMs <= 0) return { text: '00:00', expired: true };
  const totalSec = Math.floor(diffMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return {
    text: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
    expired: false,
  };
}

function formatDateTimeID(iso?: string | null): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OrderDetailPage() {
  const { orderCode } = useParams<{ orderCode: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState<{ text: string; expired: boolean }>({
    text: '--:--',
    expired: false,
  });

  const loadOrder = useCallback(
    async (silent = false) => {
      if (!orderCode) return;
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const data = await fetchOrderByCode(orderCode);
        setOrder(data);
        saveOrderToHistory(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat pesanan.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [orderCode]
  );

  useEffect(() => {
    loadOrder(false);
  }, [loadOrder]);

  // Real-time MM:SS countdown when order is PENDING_PAYMENT
  useEffect(() => {
    if (!order || order.status !== 'PENDING_PAYMENT') return;

    const tick = () => setCountdown(formatRemainingTime(order.expires_at));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [order]);

  const handleCopyCode = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.order_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const handleContinuePayment = async () => {
    if (!order?.midtrans_snap_token) return;
    await openMidtransSnap(order.midtrans_snap_token, order.midtrans_redirect_url, {
      onSuccess: () => loadOrder(true),
      onPending: () => loadOrder(true),
      onError: () => loadOrder(true),
      onClose: () => loadOrder(true),
    });
  };

  const handleMockAction = async (action: 'settle' | 'expire') => {
    if (!order) return;
    setActionLoading(true);
    try {
      const updated = await mockPayOrder(order.order_code, action);
      setOrder(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menjalankan simulasi.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8">
        <div className="h-[460px] animate-pulse rounded-2xl bg-white/80 shadow-[var(--shadow-kmerch-card)]" />
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-16 text-center sm:px-8">
        <div className="rounded-2xl bg-white p-10 shadow-[var(--shadow-kmerch-card)]">
          <h1 className="font-display text-2xl font-bold text-charcoal">
            Pesanan Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-text-muted">{error}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/track"
              className="inline-flex rounded-[10px] bg-charcoal px-5 py-2.5 font-display text-sm font-semibold text-white hover:bg-charcoal/90"
            >
              Cari Kode Lain
            </Link>
            <Link
              to="/"
              className="inline-flex rounded-[10px] bg-terracotta px-5 py-2.5 font-display text-sm font-semibold text-white hover:bg-terracotta-hover"
            >
              Kembali ke Katalog
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const meta = ORDER_STATUS_META[order.status];
  const isPaid = order.status === 'PAID_READY_FOR_PICKUP' || order.status === 'COMPLETED';
  const isCompleted = order.status === 'COMPLETED';
  const isTerminated = order.status === 'EXPIRED' || order.status === 'CANCELLED';

  const timelineSteps = [
    {
      label: 'Pesanan Dibuat',
      done: true,
      sub: formatDateTimeID(order.created_at),
    },
    {
      label: 'Pembayaran Diterima',
      done: isPaid,
      sub: isPaid ? formatDateTimeID(order.paid_at) : isTerminated ? meta.label : 'Menunggu pelunasan',
    },
    {
      label: 'Sudah Diambil di Toko',
      done: isCompleted,
      sub: isCompleted
        ? formatDateTimeID(order.picked_up_at)
        : isPaid
          ? `Jadwal: ${order.pickup_date}, ${order.pickup_time}`
          : '-',
    },
  ];

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8 sm:px-8 sm:py-10 print:max-w-none print:p-0">
      {/* Top navigation (hidden on print) */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          to="/track"
          className="inline-flex items-center gap-2 text-sm font-semibold text-charcoal transition-colors hover:text-terracotta"
        >
          <ArrowLeft className="h-4 w-4" />
          Lacak Pesanan Lain
        </Link>

        <button
          type="button"
          onClick={() => loadOrder(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-charcoal shadow-sm transition-colors hover:bg-surface-muted disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Menyinkronkan...' : 'Cek / Refresh Status'}
        </button>
      </div>

      {/* Official Receipt Card */}
      <div className="rounded-2xl bg-white p-6 shadow-[var(--shadow-kmerch-card)] sm:p-9 print:rounded-none print:p-4 print:shadow-none">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-warm pb-5">
          <div className="flex items-center gap-3">
            <img
              src="/images/logo-kmerch.webp"
              alt="KMerch"
              className="h-12 w-12 rounded-full object-cover"
            />
            <div>
              <h1 className="font-display text-lg font-extrabold text-charcoal sm:text-xl">
                NOTA PEMBAYARAN RESMI
              </h1>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-terracotta">
                  {order.order_code}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-charcoal transition-colors hover:bg-border-warm/60 print:hidden"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-status-available-text" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Salin
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <span className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${meta.badgeClass}`}>
            {meta.label}
          </span>
        </div>

        {/* 3-Step Order Progress Timeline */}
        {!isTerminated && (
          <div className="mt-5 grid gap-3 sm:grid-cols-3 print:hidden">
            {timelineSteps.map((step, idx) => (
              <div
                key={step.label}
                className={`rounded-xl border p-3.5 ${
                  step.done
                    ? 'border-status-available-text/30 bg-status-available-bg/50'
                    : 'border-border-warm bg-surface-muted/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                      step.done
                        ? 'bg-status-available-text text-white'
                        : 'bg-border-warm text-charcoal'
                    }`}
                  >
                    {step.done ? '✓' : idx + 1}
                  </span>
                  <span className="font-display text-xs font-bold text-charcoal">
                    {step.label}
                  </span>
                </div>
                <p className="mt-1.5 pl-7 text-[11px] text-text-muted">{step.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* Info Grid */}
        <div className="mt-5 grid gap-4 rounded-xl bg-surface-muted p-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Data Pembeli
            </p>
            <p className="mt-1 font-display font-bold text-charcoal">{order.customer_name}</p>
            <p className="text-xs text-text-muted">WA: {order.customer_whatsapp}</p>
            {order.customer_email && (
              <p className="text-xs text-text-muted">Email: {order.customer_email}</p>
            )}
            {order.midtrans_payment_type && (
              <p className="mt-1 text-xs font-medium text-charcoal">
                Metode Bayar: {order.midtrans_payment_type.replace('_', ' ').toUpperCase()}
              </p>
            )}
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Jadwal & Lokasi Ambil
            </p>
            <p className="mt-1 font-display font-bold text-charcoal">
              {order.pickup_date} • {order.pickup_time}
            </p>
            <p className="text-xs text-text-muted">
              {order.store_info
                ? `${order.store_info.store_name}, ${order.store_info.address}`
                : 'KMerch Kitty House, Jl. Melati No. 28, Jakarta Pusat'}
            </p>
            {order.store_info && (
              <p className="mt-0.5 text-xs text-text-muted">
                Jam Buka: {order.store_info.operating_hours}
              </p>
            )}
          </div>
        </div>

        {/* Item Table */}
        <div className="mt-6">
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            Rincian Kucing
          </p>
          <div className="mt-2 divide-y divide-border-warm/60 border-y border-border-warm/60">
            {order.items.map((it) => (
              <div key={it.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <span className="font-semibold text-charcoal">{it.cat_name_snapshot}</span>
                  <span className="ml-1.5 text-xs text-text-muted">({it.cat_breed_snapshot})</span>
                </div>
                <span className="font-display font-bold text-charcoal">
                  {formatRupiah(it.price_idr_snapshot)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {order.notes && (
          <p className="mt-3 text-xs text-text-muted">
            <strong className="text-charcoal">Catatan:</strong> {order.notes}
          </p>
        )}

        {/* Total */}
        <div className="mt-4 flex items-center justify-between pt-2">
          <span className="font-display text-base font-bold text-charcoal">
            {isPaid ? 'Total Dibayar (LUNAS)' : 'Total Tagihan'}
          </span>
          <span className="font-display text-2xl font-extrabold text-terracotta">
            {formatRupiah(order.total_amount_idr)}
          </span>
        </div>

        {/* Pickup Instructions (visible on print too!) */}
        {isPaid && order.store_info?.pickup_instructions && (
          <div className="mt-5 rounded-xl border border-border-warm bg-surface-muted/60 p-4 text-xs text-charcoal">
            <p className="flex items-center gap-1.5 font-display font-bold text-charcoal">
              <MapPin className="h-3.5 w-3.5 text-terracotta" />
              Instruksi Pengambilan di Toko
            </p>
            <p className="mt-1 leading-relaxed text-text-muted">
              {order.store_info.pickup_instructions}
            </p>
          </div>
        )}

        {/* Pending Payment Countdown & Actions */}
        {order.status === 'PENDING_PAYMENT' && (
          <div className="mt-6 space-y-3 rounded-xl bg-status-reserved-bg p-4 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-display text-xs font-bold text-status-reserved-text">
                <Clock className="h-4 w-4" />
                {countdown.expired
                  ? 'Batas waktu 30 menit telah berakhir'
                  : 'Sisa Waktu Pembayaran (Booking Lock 30 Menit)'}
              </p>
              <span className="rounded-lg bg-white px-3 py-1 font-mono text-sm font-extrabold text-terracotta">
                {countdown.text}
              </span>
            </div>

            {order.payment_mode === 'mock' ? (
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleMockAction('settle')}
                  className="inline-flex items-center gap-2 rounded-[10px] bg-status-available-text px-4 py-2.5 font-display text-xs font-semibold text-white hover:opacity-90"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Simulasikan Pembayaran Berhasil (Mock)
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleMockAction('expire')}
                  className="inline-flex items-center gap-2 rounded-[10px] border border-border-warm bg-white px-4 py-2.5 font-display text-xs font-semibold text-charcoal hover:bg-surface-muted"
                >
                  <XCircle className="h-4 w-4 text-terracotta" />
                  Simulasikan Kedaluwarsa (Lepas Kucing)
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleContinuePayment}
                  disabled={countdown.expired}
                  className="inline-flex items-center gap-2 rounded-[10px] bg-terracotta px-5 py-2.5 font-display text-sm font-semibold text-white hover:bg-terracotta-hover disabled:opacity-50"
                >
                  <CreditCard className="h-4 w-4" />
                  Lanjutkan Pembayaran Midtrans
                </button>
                <button
                  type="button"
                  onClick={() => loadOrder(true)}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-border-warm bg-white px-4 py-2.5 font-display text-xs font-semibold text-charcoal hover:bg-surface-muted"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Sudah Bayar? Cek Status
                </button>
              </div>
            )}
          </div>
        )}

        {/* Print & Navigation Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3 print:hidden">
          {isPaid && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-[10px] bg-terracotta px-5 py-2.5 font-display text-sm font-semibold text-white hover:bg-terracotta-hover"
            >
              <Printer className="h-4 w-4" />
              Cetak / Simpan PDF
            </button>
          )}
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-[10px] border border-border-warm bg-white px-5 py-2.5 font-display text-sm font-semibold text-charcoal hover:bg-surface-muted"
          >
            Kembali ke Katalog
          </Link>
        </div>
      </div>
    </main>
  );
}
