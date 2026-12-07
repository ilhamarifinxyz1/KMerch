import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, MapPin, ShoppingBag, Trash2 } from 'lucide-react';
import { fetchCatDetail, fetchStoreInfo } from '../lib/api';
import { formatAge, formatRupiah } from '../lib/format';
import type { Cat, StoreInfo } from '../types/kmerch';
import { StatusBadge } from '../components/StatusBadge';
import { useCart } from '../context/CartContext';

export function CatDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addCat, removeCat, hasCat } = useCart();

  const [cat, setCat] = useState<Cat | null>(null);
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const [activePhoto, setActivePhoto] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([fetchCatDetail(slug), fetchStoreInfo().catch(() => null)])
      .then(([catData, storeData]) => {
        if (!active) return;
        setCat(catData);
        setActivePhoto(catData.primary_photo_url);
        setStoreInfo(storeData);
      })
      .catch((err: Error) => {
        if (!active) return;
        setError(err.message || 'Profil kucing tidak ditemukan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const photos = useMemo(() => {
    if (!cat) return [];
    const list = [cat.primary_photo_url, ...(cat.gallery_urls || [])].filter(Boolean);
    return Array.from(new Set(list));
  }, [cat]);

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:px-8">
        <div className="h-[480px] animate-pulse rounded-2xl bg-white/80 shadow-[var(--shadow-kmerch-card)]" />
      </main>
    );
  }

  if (error || !cat) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-16 text-center sm:px-8">
        <div className="rounded-2xl bg-white p-10 shadow-[var(--shadow-kmerch-card)]">
          <h1 className="font-display text-2xl font-bold text-charcoal">
            Kucing Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            {error || 'Profil kucing yang kamu cari tidak tersedia.'}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-[10px] bg-terracotta px-5 py-2.5 font-display text-sm font-semibold text-white hover:bg-terracotta-hover"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Katalog
          </Link>
        </div>
      </main>
    );
  }

  const inCart = hasCat(cat.id);
  const isAvailable = cat.status === 'AVAILABLE';

  const specs = [
    ['Ras', cat.breed],
    ['Usia & Jenis Kelamin', `${formatAge(cat.age_months)} • ${cat.gender}`],
    ['Warna Bulu', cat.fur_color],
    ['Karakter / Temperamen', cat.temperament],
    ['Riwayat Vaksinasi & Kesehatan', cat.health_vaccination],
  ];

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-charcoal transition-colors hover:text-terracotta"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Katalog Kucing
      </Link>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left: Photo & Gallery */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl bg-white p-3.5 shadow-[var(--shadow-kmerch-card)]">
            <img
              src={activePhoto || cat.primary_photo_url}
              alt={`${cat.name} — ${cat.breed}`}
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          </div>

          {photos.length > 1 && (
            <div className="flex flex-wrap gap-3">
              {photos.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActivePhoto(url)}
                  className={`overflow-hidden rounded-xl border-2 bg-white p-1 transition ${
                    activePhoto === url
                      ? 'border-terracotta'
                      : 'border-transparent hover:border-border-warm'
                  }`}
                >
                  <img
                    src={url}
                    alt={`${cat.name} foto ${idx + 1}`}
                    className="h-16 w-20 rounded-lg object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Complete Profile Card */}
        <div className="rounded-2xl bg-white p-6 shadow-[var(--shadow-kmerch-card)] sm:p-8 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-3xl font-extrabold text-charcoal">
              {cat.name} — {cat.breed}
            </h1>
            <StatusBadge status={cat.status} />
          </div>

          <p className="mt-3 font-display text-3xl font-extrabold text-terracotta">
            {formatRupiah(cat.price_idr)}
          </p>

          {cat.description && (
            <p className="mt-3 text-sm leading-relaxed text-text-muted">{cat.description}</p>
          )}

          {/* Specs Table */}
          <div className="mt-5 space-y-3 rounded-xl bg-surface-muted p-4">
            {specs.map(([label, val]) => (
              <div
                key={label}
                className="grid gap-1 border-b border-border-warm/50 pb-2.5 text-sm last:border-b-0 last:pb-0 sm:grid-cols-12 sm:gap-4"
              >
                <span className="font-semibold text-text-muted sm:col-span-4">{label}</span>
                <span className="font-medium text-charcoal sm:col-span-8">{val}</span>
              </div>
            ))}
          </div>

          {/* Store Pickup Notice */}
          <div className="mt-5 rounded-xl border border-terracotta/30 bg-[#FFF7F5] p-4">
            <p className="flex items-center gap-1.5 font-display text-xs font-bold text-terracotta">
              <MapPin className="h-4 w-4" />
              Pengambilan Langsung di Toko (Store Pickup)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-charcoal">
              {storeInfo
                ? `${storeInfo.store_name} • ${storeInfo.address} (${storeInfo.operating_hours})`
                : 'KMerch Kitty House • Jl. Melati No. 28, Jakarta Pusat (09.00–19.00 WIB)'}
            </p>
          </div>

          {/* CTA Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {!isAvailable ? (
              <button
                type="button"
                disabled
                className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-[10px] bg-status-sold-bg px-6 py-3.5 font-display text-sm font-semibold text-status-sold-text"
              >
                {cat.status === 'RESERVED'
                  ? 'Kucing ini sedang dalam proses pembayaran pembeli lain'
                  : 'Kucing ini sudah terjual'}
              </button>
            ) : inCart ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/checkout')}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-[10px] bg-terracotta px-6 py-3.5 font-display text-sm font-semibold text-white transition-colors hover:bg-terracotta-hover"
                >
                  <Check className="h-4 w-4" />
                  Sudah di Keranjang — Lanjut Checkout
                </button>
                <button
                  type="button"
                  onClick={() => removeCat(cat.id)}
                  title="Hapus dari keranjang"
                  className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-border-warm bg-white px-4 py-3.5 text-sm font-semibold text-charcoal transition-colors hover:bg-surface-muted"
                >
                  <Trash2 className="h-4 w-4 text-terracotta" />
                  Hapus
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => addCat(cat)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-[10px] bg-terracotta px-6 py-3.5 font-display text-sm font-semibold text-white transition-colors hover:bg-terracotta-hover"
              >
                <ShoppingBag className="h-4 w-4" />
                + Tambah ke Keranjang
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
