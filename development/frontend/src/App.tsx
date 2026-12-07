import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartProvider, useCart } from './context/CartContext';
import { CatalogPage } from './pages/CatalogPage';
import { CatDetailPage } from './pages/CatDetailPage';
import { formatAge, formatRupiah } from './lib/format';

function CartPreviewPlaceholder() {
  const { items, totalIDR, removeCat } = useCart();

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-12 sm:px-8">
      <div className="rounded-2xl bg-white p-6 shadow-[var(--shadow-kmerch-card)] sm:p-8">
        <h1 className="font-display text-2xl font-extrabold text-charcoal">
          Checkout ({items.length} Kucing)
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Form Checkout lengkap + pembayaran Midtrans Snap akan diaktifkan pada Milestone 3.3.
        </p>

        {items.length === 0 ? (
          <div className="mt-6 rounded-xl bg-surface-muted p-6 text-center">
            <p className="text-sm text-text-muted">Keranjang belanjamu masih kosong.</p>
            <Link
              to="/"
              className="mt-3 inline-flex rounded-[10px] bg-terracotta px-5 py-2.5 font-display text-sm font-semibold text-white hover:bg-terracotta-hover"
            >
              Jelajahi Katalog Kucing
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-xl bg-surface-muted p-3.5"
              >
                <div className="flex items-center gap-3.5">
                  <img
                    src={item.primary_photo_url}
                    alt={item.name}
                    className="h-14 w-14 rounded-lg object-cover"
                  />
                  <div>
                    <p className="font-display font-bold text-charcoal">{item.name}</p>
                    <p className="text-xs text-text-muted">
                      {item.breed} • {item.gender} • {formatAge(item.age_months)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-display font-bold text-terracotta">
                    {formatRupiah(item.price_idr)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCat(item.id)}
                    className="rounded-lg p-2 text-text-muted hover:bg-white hover:text-terracotta"
                    title="Hapus"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-border-warm pt-4">
              <span className="font-display font-bold text-charcoal">Total Sementara</span>
              <span className="font-display text-xl font-extrabold text-terracotta">
                {formatRupiah(totalIDR)}
              </span>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function PlaceholderPage({ title, milestone }: { title: string; milestone: string }) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-16 sm:px-8">
      <div className="rounded-2xl bg-white p-8 shadow-[var(--shadow-kmerch-card)]">
        <h1 className="font-display text-2xl font-extrabold text-charcoal">{title}</h1>
        <p className="mt-2 text-sm text-text-muted">
          Fitur ini dijadwalkan pada {milestone} sesuai roadmap SDLC KMerch.
        </p>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-pearl text-charcoal">
          <Navbar />
          <Routes>
            <Route path="/" element={<CatalogPage />} />
            <Route path="/cats/:slug" element={<CatDetailPage />} />
            <Route path="/checkout" element={<CartPreviewPlaceholder />} />
            <Route
              path="/track"
              element={<PlaceholderPage title="Lacak Pesanan & Nota Pembayaran" milestone="Milestone 3.4" />}
            />
            <Route
              path="/admin/*"
              element={<PlaceholderPage title="Admin Dashboard" milestone="Milestone 3.5" />}
            />
          </Routes>
          <Footer />
        </div>
      </BrowserRouter>
    </CartProvider>
  );
}
