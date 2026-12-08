import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock } from 'lucide-react';
import { adminLogin } from '../lib/adminApi';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@kmerch.local');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await adminLogin(email.trim(), password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-pearl px-5 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-[var(--shadow-kmerch-card)]">
        <div className="flex flex-col items-center text-center">
          <img
            src="/images/logo-kmerch.webp"
            alt="KMerch Logo"
            className="h-14 w-14 rounded-full object-cover shadow-sm"
          />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-charcoal">
            Login Admin KMerch
          </h1>
          <p className="mt-1 text-xs text-text-muted">
            Masuk untuk mengelola katalog kucing, pesanan pickup, dan info toko.
          </p>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-terracotta/40 bg-[#FFF5F3] p-3.5 text-xs text-terracotta">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-charcoal">
              Email Admin
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-[10px] border border-border-warm bg-surface-muted px-4 py-3 text-sm text-charcoal focus:border-terracotta focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-charcoal">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password admin"
              className="w-full rounded-[10px] border border-border-warm bg-surface-muted px-4 py-3 text-sm text-charcoal focus:border-terracotta focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-terracotta px-5 py-3 font-display text-sm font-semibold text-white transition-colors hover:bg-terracotta-hover disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {loading ? 'Memverifikasi...' : 'Masuk ke Dashboard'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="text-xs font-semibold text-text-muted transition-colors hover:text-terracotta"
          >
            ← Kembali ke Halaman Toko
          </Link>
        </div>
      </div>
    </div>
  );
}
