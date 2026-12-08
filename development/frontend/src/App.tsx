import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartProvider } from './context/CartContext';
import { CatalogPage } from './pages/CatalogPage';
import { CatDetailPage } from './pages/CatDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function StorefrontLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-pearl text-charcoal">
      <Navbar />
      <Outlet />
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<StorefrontLayout />}>
            <Route path="/" element={<CatalogPage />} />
            <Route path="/cats/:slug" element={<CatDetailPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders/:orderCode" element={<OrderDetailPage />} />
            <Route path="/track" element={<TrackOrderPage />} />
          </Route>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}
