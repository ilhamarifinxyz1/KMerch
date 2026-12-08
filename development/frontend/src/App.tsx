import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartProvider } from './context/CartContext';
import { CatalogPage } from './pages/CatalogPage';
import { CatDetailPage } from './pages/CatDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderDetailPage } from './pages/OrderDetailPage';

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
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders/:orderCode" element={<OrderDetailPage />} />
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
