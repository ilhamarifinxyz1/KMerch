import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, CreditCard, Printer, XCircle } from 'lucide-react';
import { fetchOrderByCode, mockPayOrder } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { openMidtransSnap } from '../lib/midtrans';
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

export function OrderDetailPage() {
  const { orderCode } = useParams<{ orderCode: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadOrder = () => {
    if (!orderCode) return;
    setLoading(true);
    setError(null);
    fetchOrderByCode(orderCode)
      .then(setOrder)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
  }, [orderCode]);

  const handleContinuePayment = async () => {
    if (!order?.midtrans_snap_token) return;
    await openMidtransSnap(order.midtrans_snap_token, order.midtrans_redirect_url, {
      onSuccess: () => loadOrder(),
      onPending: () => loadOrder(),
      onError: () => loadOrder(),
      onClose: () => loadOrder(),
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
        <div className="h-96 animate-pulse rounded-2xl bg-white/80 shadow-[var(--shadow-kmerch-card)]" />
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
          <Link
            to="/"
            className="mt-6 inline-flex rounded-[10px] bg-terracotta px-5 py-2.5 font-display text-sm font-semibold text-white hover:bg-terracotta-hover"
          >
            Kembali ke Katalog
          </Link>
        </div>
      </main>
    );
  }

  const meta = ORDER_STATUS_META[order.status];

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 sm:px-8">
      <div className="rounded-2xl bg-white p-6 shadow-[var(--shadow-kmerch-card)] sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-warm pb-5">
          <div className="flex items-center gap-3">
            <img
              src="/images/logo-kmerch.webp"
              alt="KMerch"
              className="h-11 w-11 rounded-full object-cover"
            />
            <div>
              <h1 className="font-display text-lg font-extrabold text-charcoal">
                NOTA PEMBAYARAN RESMI
              </h1>
              <p className="text-sm font-bold text-terracotta">
                Kode Pesanan: {order.order_code}
              </p>
            </div>
          </div>
          <span className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${meta.badgeClass}`}>
            {meta.label}
          </span>
        </div>

        {/* Info Grid */}
        <div className="mt-5 grid gap-4 rounded-xl bg-surface-muted p-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Data Pembeli
            </p>
            <p className="mt-1 font-display font-bold text-charcoal">{order.customer_name}</p>
            <p className="text-xs text-text-muted">WA: {order.customer_whatsapp}</p>
            {order.midtrans_payment_type && (
              <p className="text-xs text-text-muted">
                Metode: {order.midtrans_payment_type.toUpperCase()}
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
          </div>
        </div>

        {/* Items */}
        <div className="mt-6 divide-y divide-border-warm/60">
          {order.items.map((it) => (
            <div key={it.id} className="flex items-center justify-between py-3 text-sm">
              <span className="font-medium text-charcoal">
                {it.cat_name_snapshot} ({it.cat_breed_snapshot})
              </span>
              <span className="font-display font-bold text-charcoal">
                {formatRupiah(it.price_idr_snapshot)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border-warm pt-4">
          <span className="font-display text-base font-bold text-charcoal">
            Total Pembayaran
          </span>
          <span className="font-display text-2xl font-extrabold text-terracotta">
            {formatRupiah(order.total_amount_idr)}
          </span>
        </div>

        {/* Pending Payment Actions */}
        {order.status === 'PENDING_PAYMENT' && (
          <div className="mt-6 space-y-3 rounded-xl bg-status-reserved-bg p-4 print:hidden">
            <p className="flex items-center gap-1.5 font-display text-xs font-bold text-status-reserved-text">
              <Clock className="h-4 w-4" />
              Batas Pembayaran: {new Date(order.expires_at).toLocaleTimeString('id-ID')}
            </p>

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
              <button
                type="button"
                onClick={handleContinuePayment}
                className="inline-flex items-center gap-2 rounded-[10px] bg-terracotta px-5 py-2.5 font-display text-sm font-semibold text-white hover:bg-terracotta-hover"
              >
                <CreditCard className="h-4 w-4" />
                Lanjutkan Pembayaran Midtrans
              </button>
            )}
          </div>
        )}

        {/* Print & Navigation Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3 print:hidden">
          {(order.status === 'PAID_READY_FOR_PICKUP' || order.status === 'COMPLETED') && (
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
