import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Receipt, Search, Trash2 } from 'lucide-react';
import { formatRupiah } from '../lib/format';
import {
  loadOrderHistory,
  removeOrderFromHistory,
  type SavedOrderEntry,
} from '../lib/orderHistory';

export function TrackOrderPage() {
  const navigate = useNavigate();
  const [orderCode, setOrderCode] = useState('');
  const [history, setHistory] = useState<SavedOrderEntry[]>(loadOrderHistory);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = orderCode.trim().toUpperCase();
    if (!trimmed) return;
    navigate(`/orders/${encodeURIComponent(trimmed)}`);
  };

  const handleRemoveHistory = (code: string) => {
    removeOrderFromHistory(code);
    setHistory(loadOrderHistory());
  };

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-terracotta shadow-sm">
          <Receipt className="h-3.5 w-3.5" />
          Lacak Status & Nota Pembayaran Resmi
        </span>
        <h1 className="mt-4 font-display text-3xl font-extrabold text-charcoal sm:text-4xl">
          Lacak Pesanan KMerch
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          Masukkan Kode Pesanan (contoh: <strong className="text-charcoal">KM-20261207-QKML</strong>)
          untuk mengecek status pembayaran atau mencetak ulang Nota Pembayaranmu.
        </p>
      </div>

      {/* Search Box */}
      <form
        onSubmit={handleSubmit}
        className="mt-8 flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-[var(--shadow-kmerch-card)] sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            required
            value={orderCode}
            onChange={(e) => setOrderCode(e.target.value)}
            placeholder="Masukkan Kode Pesanan (mis. KM-20261207-XXXX)"
            className="w-full rounded-[10px] border border-border-warm bg-surface-muted py-3 pr-4 pl-10 font-mono text-sm font-semibold uppercase text-charcoal placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-text-muted focus:border-terracotta focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-charcoal px-6 py-3 font-display text-sm font-semibold text-white transition-colors hover:bg-charcoal/90"
        >
          Lacak Pesanan
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {/* Recent Orders on This Device */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-charcoal">
            <Clock className="h-4 w-4 text-terracotta" />
            Pesanan Terakhir di Perangkat Ini
          </h2>
          {history.length > 0 && (
            <span className="text-xs text-text-muted">{history.length} pesanan tersimpan</span>
          )}
        </div>

        {history.length === 0 ? (
          <div className="mt-4 rounded-2xl bg-white/80 p-8 text-center shadow-[var(--shadow-kmerch-card)]">
            <p className="text-sm text-text-muted">
              Belum ada riwayat pesanan yang tersimpan di browser ini. Setelah kamu checkout, kode
              pesanan akan otomatis muncul di sini agar mudah dibuka kembali.
            </p>
            <Link
              to="/"
              className="mt-4 inline-flex rounded-[10px] bg-terracotta px-5 py-2.5 font-display text-sm font-semibold text-white hover:bg-terracotta-hover"
            >
              Jelajahi Katalog Kucing
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {history.map((item) => (
              <div
                key={item.order_code}
                className="flex flex-col justify-between gap-4 rounded-2xl bg-white p-5 shadow-[var(--shadow-kmerch-card)] sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-terracotta">
                      {item.order_code}
                    </span>
                    <span className="text-xs text-text-muted">• {item.customer_name}</span>
                  </div>
                  <p className="text-xs font-medium text-charcoal">
                    Kucing: {item.cat_names.join(', ') || '-'}
                  </p>
                  <p className="text-xs text-text-muted">
                    Jadwal Ambil: {item.pickup_date} • {item.pickup_time}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="font-display text-base font-extrabold text-charcoal">
                    {formatRupiah(item.total_amount_idr)}
                  </span>
                  <Link
                    to={`/orders/${encodeURIComponent(item.order_code)}`}
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-terracotta px-4 py-2 font-display text-xs font-semibold text-white hover:bg-terracotta-hover"
                  >
                    Buka Nota
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleRemoveHistory(item.order_code)}
                    title="Hapus dari riwayat perangkat ini"
                    className="rounded-lg p-2 text-text-muted transition-colors hover:bg-surface-muted hover:text-terracotta"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
