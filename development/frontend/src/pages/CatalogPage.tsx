import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapPin, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { fetchCats, fetchStoreInfo, type CatQueryParams } from '../lib/api';
import type { Cat, StoreInfo } from '../types/kmerch';
import { CatCard } from '../components/CatCard';

const PRICE_PRESETS: Record<string, { label: string; min?: number; max?: number }> = {
  all: { label: 'Semua Harga' },
  under_1m: { label: '< Rp 1 Juta', max: 999999 },
  '1m_2m': { label: 'Rp 1 – 2 Juta', min: 1000000, max: 2000000 },
  over_2m: { label: '> Rp 2 Juta', min: 2000001 },
};

const AGE_PRESETS: Record<string, { label: string; min?: number; max?: number }> = {
  all: { label: 'Semua Usia' },
  under_6: { label: 'Kitten (< 6 Bln)', max: 5 },
  '6_12': { label: 'Remaja (6–12 Bln)', min: 6, max: 12 },
  over_12: { label: 'Dewasa (> 12 Bln)', min: 13 },
};

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const breed = searchParams.get('breed') || 'ALL';
  const pricePreset = searchParams.get('price') || 'all';
  const agePreset = searchParams.get('age') || 'all';
  const sort = searchParams.get('sort') || 'default';
  const onlyAvailable = searchParams.get('available') === '1';

  const [cats, setCats] = useState<Cat[]>([]);
  const [breeds, setBreeds] = useState<string[]>([]);
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sync debounced text search into URL query string (300ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const currentQ = searchParams.get('q') || '';
      if (searchInput.trim() === currentQ) return;
      const next = new URLSearchParams(searchParams);
      if (searchInput.trim()) {
        next.set('q', searchInput.trim());
      } else {
        next.delete('q');
      }
      setSearchParams(next, { replace: true });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput, searchParams, setSearchParams]);

  const updateParam = (key: string, value: string, defaultVal: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultVal) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilter =
    Boolean(searchParams.get('q')) ||
    breed !== 'ALL' ||
    pricePreset !== 'all' ||
    agePreset !== 'all' ||
    sort !== 'default' ||
    onlyAvailable;

  // Fetch cats whenever URL query params change
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const pCfg = PRICE_PRESETS[pricePreset] || PRICE_PRESETS.all;
    const aCfg = AGE_PRESETS[agePreset] || AGE_PRESETS.all;

    const params: CatQueryParams = {
      q: searchParams.get('q') || undefined,
      breed: breed !== 'ALL' ? breed : undefined,
      status: onlyAvailable ? 'AVAILABLE' : 'ALL',
      min_price: pCfg.min,
      max_price: pCfg.max,
      min_age: aCfg.min,
      max_age: aCfg.max,
      sort,
    };

    fetchCats(params)
      .then((res) => {
        if (!active) return;
        setCats(res.cats);
        if (res.breeds.length > 0) {
          setBreeds(res.breeds);
        }
      })
      .catch((err: Error) => {
        if (!active) return;
        setError(err.message || 'Gagal memuat katalog kucing.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchParams, breed, pricePreset, agePreset, sort, onlyAvailable]);

  // Fetch store info once
  useEffect(() => {
    fetchStoreInfo()
      .then(setStoreInfo)
      .catch(() => {
        // fallback handled gracefully
      });
  }, []);

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-5 pb-16 sm:px-8">
      {/* Hero Section */}
      <section className="grid items-center gap-10 py-10 lg:grid-cols-12 lg:py-14">
        <div className="space-y-5 lg:col-span-7">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-terracotta shadow-sm">
            🐾 Store Pickup Resmi • Profil Kesehatan Transparan
          </span>
          <h1 className="font-display text-3xl leading-tight font-extrabold text-charcoal sm:text-5xl">
            Temukan Kucing Impianmu dengan Profil Lengkap & Checkout Praktis
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-text-muted">
            Lihat foto asli, riwayat vaksinasi, karakter, dan harga transparan dalam satu tempat.
            Bayar aman via Midtrans, lalu langsung jemput di toko kami.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#katalog"
              className="inline-flex items-center justify-center rounded-[10px] bg-terracotta px-6 py-3 font-display text-sm font-semibold text-white transition-colors hover:bg-terracotta-hover"
            >
              Jelajahi Katalog ↓
            </a>
            <Link
              to="/track"
              className="inline-flex items-center justify-center rounded-[10px] border border-charcoal bg-white px-5 py-3 font-display text-sm font-semibold text-charcoal transition-colors hover:bg-surface-muted"
            >
              Lacak Pesanan
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-[20px] bg-white p-3 shadow-[var(--shadow-kmerch-card)]">
            <img
              src="/images/caca.webp"
              alt="Caca — Kucing Persia KMerch"
              className="aspect-[4/3] w-full rounded-[14px] object-cover"
            />
          </div>
        </div>
      </section>

      {/* Search & Filter Bar */}
      <section id="katalog" className="scroll-mt-24">
        <div className="rounded-2xl bg-white p-4 shadow-[var(--shadow-kmerch-card)]">
          <div className="grid gap-3 md:grid-cols-12">
            {/* Search input */}
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama kucing, ras, atau warna bulu..."
                className="w-full rounded-lg border border-border-warm bg-surface-muted py-2.5 pr-3 pl-10 text-sm text-charcoal placeholder:text-text-muted focus:border-terracotta focus:outline-none"
              />
            </div>

            {/* Breed select */}
            <div className="md:col-span-2">
              <select
                value={breed}
                onChange={(e) => updateParam('breed', e.target.value, 'ALL')}
                aria-label="Filter Ras"
                className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2.5 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
              >
                <option value="ALL">Semua Ras</option>
                {breeds.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {/* Price preset */}
            <div className="md:col-span-2">
              <select
                value={pricePreset}
                onChange={(e) => updateParam('price', e.target.value, 'all')}
                aria-label="Filter Harga"
                className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2.5 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
              >
                {Object.entries(PRICE_PRESETS).map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Age preset */}
            <div className="md:col-span-2">
              <select
                value={agePreset}
                onChange={(e) => updateParam('age', e.target.value, 'all')}
                aria-label="Filter Usia"
                className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2.5 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
              >
                {Object.entries(AGE_PRESETS).map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort */}
            <div className="md:col-span-2">
              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value, 'default')}
                aria-label="Urutkan"
                className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2.5 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
              >
                <option value="default">Urutkan: Tersedia Dulu</option>
                <option value="price_asc">Harga Terendah</option>
                <option value="price_desc">Harga Tertinggi</option>
                <option value="age_asc">Usia Termuda</option>
              </select>
            </div>
          </div>

          {/* Secondary filter bar */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border-warm/60 pt-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-charcoal">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => updateParam('available', e.target.checked ? '1' : '', '')}
                className="h-4 w-4 rounded border-border-warm accent-terracotta"
              />
              <span>Hanya tampilkan yang Tersedia</span>
            </label>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-terracotta transition-colors hover:bg-surface-muted"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filter
              </button>
            )}
          </div>
        </div>

        {/* Catalog Heading */}
        <div className="mt-8 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-charcoal">
            Katalog Kucing {!loading && `(${cats.length} Ekor)`}
          </h2>
          <span className="hidden items-center gap-1.5 text-xs font-medium text-text-muted sm:inline-flex">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filter otomatis aktif
          </span>
        </div>

        {/* Grid State */}
        {loading ? (
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-[380px] animate-pulse rounded-2xl bg-white/80 p-4 shadow-[var(--shadow-kmerch-card)]"
              >
                <div className="h-52 rounded-xl bg-surface-muted" />
                <div className="mt-4 h-6 w-1/2 rounded bg-surface-muted" />
                <div className="mt-2 h-4 w-3/4 rounded bg-surface-muted" />
                <div className="mt-6 h-8 w-full rounded bg-surface-muted" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-[var(--shadow-kmerch-card)]">
            <p className="font-display text-lg font-bold text-terracotta">
              Gagal Memuat Katalog
            </p>
            <p className="mt-1 text-sm text-text-muted">{error}</p>
          </div>
        ) : cats.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-white p-10 text-center shadow-[var(--shadow-kmerch-card)]">
            <p className="font-display text-lg font-bold text-charcoal">
              Tidak ada kucing yang cocok dengan filter ini
            </p>
            <p className="mt-1 text-sm text-text-muted">
              Coba ubah kata kunci pencarian atau reset filter untuk melihat semua kucing KMerch.
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex items-center gap-2 rounded-[10px] bg-terracotta px-5 py-2.5 font-display text-sm font-semibold text-white hover:bg-terracotta-hover"
              >
                <RotateCcw className="h-4 w-4" />
                Tampilkan Semua Kucing
              </button>
            )}
          </div>
        ) : (
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {cats.map((cat) => (
              <CatCard key={cat.id} cat={cat} />
            ))}
          </div>
        )}
      </section>

      {/* Store Pickup Info Section */}
      {storeInfo && (
        <section
          id="info-toko"
          className="mt-14 rounded-2xl bg-white p-6 shadow-[var(--shadow-kmerch-card)] sm:p-8"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-terracotta">
                <MapPin className="h-4 w-4" />
                Lokasi Pengambilan Resmi (Store Pickup)
              </span>
              <h3 className="font-display text-2xl font-bold text-charcoal">
                {storeInfo.store_name}
              </h3>
              <p className="text-sm text-charcoal">{storeInfo.address}</p>
              <p className="text-xs text-text-muted">
                Jam Operasional: <strong>{storeInfo.operating_hours}</strong> • WhatsApp:{' '}
                <strong>{storeInfo.whatsapp_number}</strong>
              </p>
            </div>
            <div className="max-w-md rounded-xl border border-border-warm bg-surface-muted p-4 text-xs leading-relaxed text-charcoal">
              <p className="font-display font-bold text-charcoal">Catatan Pengambilan:</p>
              <p className="mt-1 text-text-muted">{storeInfo.pickup_instructions}</p>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
