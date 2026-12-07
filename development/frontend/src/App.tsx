import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { fetchHealth, type HealthData } from './lib/api';

function HomeShell() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  useEffect(() => {
    fetchHealth()
      .then((data) => {
        setHealth(data);
        setHealthError(null);
      })
      .catch(() => {
        setHealthError('Backend API belum aktif di localhost:8080');
      });
  }, []);

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-12 sm:px-8">
      <section className="grid items-center gap-10 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-terracotta shadow-sm">
            🐾 Store Pickup Resmi • Profil Kesehatan Transparan
          </span>
          <h1 className="font-display text-3xl leading-tight font-extrabold text-charcoal sm:text-5xl">
            Temukan Kucing Impianmu dengan Profil Lengkap & Checkout Praktis
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-text-muted">
            Pondasi aplikasi KMerch (Milestone 3.1) siap digunakan. Di Milestone 3.2,
            katalog interaktif Caca, Cici, dan Adi akan langsung terhubung ke API Go + Supabase.
          </p>

          <div className="inline-flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm shadow-[var(--shadow-kmerch-card)]">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                health?.status === 'ok' ? 'bg-status-available-text' : 'bg-status-reserved-text'
              }`}
            />
            {health ? (
              <span className="font-medium text-charcoal">
                API Status: <strong>{health.status.toUpperCase()}</strong> • Database:{' '}
                <strong>{health.db}</strong>
              </span>
            ) : (
              <span className="text-text-muted">{healthError || 'Mengecek koneksi API...'}</span>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-white p-3 shadow-[var(--shadow-kmerch-card)]">
            <img
              src="/images/caca.webp"
              alt="Caca — Kucing Persia KMerch"
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          </div>
        </div>
      </section>
    </main>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-16 sm:px-8">
      <div className="rounded-2xl bg-white p-8 shadow-[var(--shadow-kmerch-card)]">
        <h1 className="font-display text-2xl font-extrabold text-charcoal">{title}</h1>
        <p className="mt-2 text-sm text-text-muted">
          Halaman ini akan diimplementasikan pada milestone berikutnya sesuai roadmap SDLC KMerch.
        </p>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-pearl text-charcoal">
        <Navbar cartCount={0} />
        <Routes>
          <Route path="/" element={<HomeShell />} />
          <Route path="/checkout" element={<PlaceholderPage title="Keranjang & Checkout" />} />
          <Route path="/track" element={<PlaceholderPage title="Lacak Pesanan & Nota" />} />
          <Route path="/admin/*" element={<PlaceholderPage title="Admin Dashboard" />} />
        </Routes>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
