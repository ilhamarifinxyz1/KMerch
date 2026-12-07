import { Link, NavLink } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';

interface NavbarProps {
  cartCount?: number;
}

export function Navbar({ cartCount = 0 }: NavbarProps) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `font-display text-sm transition-colors ${
      isActive ? 'font-bold text-pearl' : 'font-medium text-slate-300 hover:text-pearl'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-charcoal text-white shadow-sm print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/images/logo-kmerch.webp"
            alt="KMerch Logo"
            className="h-10 w-10 rounded-full object-cover ring-2 ring-white/15"
          />
          <span className="font-display text-xl font-extrabold tracking-tight text-white">
            KMerch
          </span>
        </Link>

        <nav className="flex items-center gap-6">
          <NavLink to="/" end className={linkClass}>
            Katalog Kucing
          </NavLink>
          <NavLink to="/track" className={linkClass}>
            Lacak Pesanan
          </NavLink>
          <Link
            to="/checkout"
            className="inline-flex items-center gap-2 rounded-[10px] bg-terracotta px-4 py-2 font-display text-sm font-semibold text-white transition-colors hover:bg-terracotta-hover"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Keranjang ({cartCount})</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
