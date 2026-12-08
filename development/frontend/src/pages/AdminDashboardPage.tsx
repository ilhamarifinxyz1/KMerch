import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Cat as CatIcon,
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  Receipt,
  Search,
  Store,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  cancelAdminOrder,
  clearAdminSession,
  confirmOrderPickup,
  createAdminCat,
  deleteAdminCat,
  fetchAdminCats,
  fetchAdminDashboard,
  fetchAdminOrders,
  getAdminToken,
  getStoredAdmin,
  updateAdminCat,
  updateAdminStoreInfo,
  uploadAdminPhoto,
  type AdminDashboardStats,
  type UpsertCatPayload,
} from '../lib/adminApi';
import { fetchStoreInfo } from '../lib/api';
import { formatAge, formatRupiah } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';
import type { Cat, Order, StoreInfo } from '../types/kmerch';

type AdminTab = 'dashboard' | 'cats' | 'orders' | 'store';

const EMPTY_CAT_FORM: UpsertCatPayload = {
  name: '',
  breed: '',
  age_months: 6,
  gender: 'Betina',
  fur_color: '',
  temperament: '',
  health_vaccination: '',
  description: '',
  price_idr: 1500000,
  status: 'AVAILABLE',
  primary_photo_url: '',
  gallery_urls: [],
};

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const admin = getStoredAdmin();

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [cats, setCats] = useState<Cat[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [orderQuery, setOrderQuery] = useState('');
  const [storeForm, setStoreForm] = useState<Omit<StoreInfo, 'pickup_times'>>({
    store_name: '',
    address: '',
    operating_hours: '',
    whatsapp_number: '',
    pickup_instructions: '',
  });

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Cat modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catForm, setCatForm] = useState<UpsertCatPayload>(EMPTY_CAT_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleAuthError = useCallback(
    (err: unknown) => {
      if (err instanceof Error && err.message === 'UNAUTHORIZED') {
        navigate('/admin/login', { replace: true });
        return true;
      }
      return false;
    },
    [navigate]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, c, o, st] = await Promise.all([
        fetchAdminDashboard(),
        fetchAdminCats(),
        fetchAdminOrders(orderStatusFilter, orderQuery),
        fetchStoreInfo().catch(() => null),
      ]);
      setStats(s);
      setCats(c);
      setOrders(o);
      if (st) {
        setStoreForm({
          store_name: st.store_name,
          address: st.address,
          operating_hours: st.operating_hours,
          whatsapp_number: st.whatsapp_number,
          pickup_instructions: st.pickup_instructions,
        });
      }
    } catch (err) {
      if (!handleAuthError(err)) {
        setFeedback({
          type: 'err',
          text: err instanceof Error ? err.message : 'Gagal memuat data Admin.',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [orderStatusFilter, orderQuery, handleAuthError]);

  useEffect(() => {
    if (!getAdminToken()) {
      navigate('/admin/login', { replace: true });
      return;
    }
    loadAll();
  }, [navigate, loadAll]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => setFeedback(null), 4000);
  };

  const openCreateCat = () => {
    setEditingCatId(null);
    setCatForm(EMPTY_CAT_FORM);
    setCatModalOpen(true);
  };

  const openEditCat = (cat: Cat) => {
    setEditingCatId(cat.id);
    setCatForm({
      name: cat.name,
      breed: cat.breed,
      age_months: cat.age_months,
      gender: cat.gender,
      fur_color: cat.fur_color,
      temperament: cat.temperament,
      health_vaccination: cat.health_vaccination,
      description: cat.description,
      price_idr: cat.price_idr,
      status: cat.status,
      primary_photo_url: cat.primary_photo_url,
      gallery_urls: cat.gallery_urls || [],
    });
    setCatModalOpen(true);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadAdminPhoto(file);
      setCatForm((prev) => ({ ...prev, primary_photo_url: url }));
      showToast('ok', 'Foto berhasil diunggah ke Supabase Storage.');
    } catch (err) {
      if (!handleAuthError(err)) {
        showToast('err', err instanceof Error ? err.message : 'Gagal mengunggah foto.');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSaveCat = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCatId) {
        await updateAdminCat(editingCatId, catForm);
        showToast('ok', `Profil ${catForm.name} berhasil diperbarui.`);
      } else {
        await createAdminCat(catForm);
        showToast('ok', `${catForm.name} berhasil ditambahkan ke katalog.`);
      }
      setCatModalOpen(false);
      await loadAll();
    } catch (err) {
      if (!handleAuthError(err)) {
        showToast('err', err instanceof Error ? err.message : 'Gagal menyimpan data kucing.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCat = async (cat: Cat) => {
    if (!window.confirm(`Hapus permanen kucing "${cat.name}" dari katalog?`)) return;
    try {
      await deleteAdminCat(cat.id);
      showToast('ok', `${cat.name} berhasil dihapus.`);
      await loadAll();
    } catch (err) {
      if (!handleAuthError(err)) {
        showToast('err', err instanceof Error ? err.message : 'Gagal menghapus kucing.');
      }
    }
  };

  const handleConfirmPickup = async (order: Order) => {
    if (!window.confirm(`Konfirmasi pesanan ${order.order_code} (${order.customer_name}) sudah diambil di toko?`)) {
      return;
    }
    try {
      await confirmOrderPickup(order.id);
      showToast('ok', `Pesanan ${order.order_code} selesai (sudah diambil).`);
      await loadAll();
    } catch (err) {
      if (!handleAuthError(err)) {
        showToast('err', err instanceof Error ? err.message : 'Gagal konfirmasi pengambilan.');
      }
    }
  };

  const handleCancelOrder = async (order: Order) => {
    if (!window.confirm(`Batalkan pesanan ${order.order_code} dan kembalikan kucing ke status AVAILABLE?`)) {
      return;
    }
    try {
      await cancelAdminOrder(order.id);
      showToast('ok', `Pesanan ${order.order_code} dibatalkan.`);
      await loadAll();
    } catch (err) {
      if (!handleAuthError(err)) {
        showToast('err', err instanceof Error ? err.message : 'Gagal membatalkan pesanan.');
      }
    }
  };

  const handleSaveStore = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateAdminStoreInfo(storeForm);
      showToast('ok', 'Informasi toko berhasil diperbarui.');
    } catch (err) {
      if (!handleAuthError(err)) {
        showToast('err', err instanceof Error ? err.message : 'Gagal menyimpan info toko.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    clearAdminSession();
    navigate('/admin/login', { replace: true });
  };

  const readyPickupOrders = orders.filter((o) => o.status === 'PAID_READY_FOR_PICKUP');

  return (
    <div className="flex min-h-screen flex-col bg-pearl text-charcoal lg:flex-row">
      {/* Sidebar Charcoal Blue */}
      <aside className="flex w-full shrink-0 flex-col bg-charcoal p-5 text-white lg:w-64 lg:p-6">
        <div className="flex items-center justify-between lg:justify-start lg:gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/images/logo-kmerch.webp"
              alt="KMerch"
              className="h-9 w-9 rounded-full object-cover"
            />
            <div>
              <p className="font-display text-base font-extrabold">KMerch Admin</p>
              <p className="text-[11px] text-slate-400">{admin?.email || 'Pengelola Toko'}</p>
            </div>
          </div>
        </div>

        <nav className="mt-6 flex flex-wrap gap-2 lg:flex-col">
          {[
            { id: 'dashboard' as AdminTab, label: 'Dashboard Ringkasan', icon: LayoutDashboard },
            { id: 'cats' as AdminTab, label: `Katalog Kucing (${cats.length})`, icon: CatIcon },
            { id: 'orders' as AdminTab, label: `Pesanan & Pickup (${orders.length})`, icon: Receipt },
            { id: 'store' as AdminTab, label: 'Pengaturan Toko', icon: Store },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2.5 rounded-[10px] px-3.5 py-2.5 text-left font-display text-sm font-semibold transition-colors ${
                tab === id
                  ? 'bg-terracotta text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="mt-6 flex items-center justify-between gap-2 border-t border-white/10 pt-4 lg:mt-auto lg:flex-col lg:items-stretch">
          <Link
            to="/"
            className="rounded-lg px-3 py-2 text-center text-xs font-medium text-pearl hover:bg-white/10"
          >
            Lihat Toko Publik →
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-display text-2xl font-extrabold text-charcoal sm:text-3xl">
              {tab === 'dashboard' && 'Dashboard Pengelola Toko'}
              {tab === 'cats' && 'Kelola Katalog Kucing'}
              {tab === 'orders' && 'Pesanan & Verifikasi Pickup'}
              {tab === 'store' && 'Pengaturan Info Toko'}
            </h1>
            <button
              type="button"
              onClick={openCreateCat}
              className="inline-flex items-center gap-2 rounded-[10px] bg-terracotta px-4 py-2.5 font-display text-sm font-semibold text-white hover:bg-terracotta-hover"
            >
              <Plus className="h-4 w-4" />
              Tambah Kucing Baru
            </button>
          </div>

          {feedback && (
            <div
              className={`rounded-xl px-4 py-3 text-sm font-medium ${
                feedback.type === 'ok'
                  ? 'bg-status-available-bg text-status-available-text'
                  : 'bg-[#FFF5F3] text-terracotta'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {tab === 'dashboard' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl bg-white p-5 shadow-[var(--shadow-kmerch-card)]">
                  <p className="text-xs font-medium text-text-muted">Kucing Tersedia</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-status-available-text">
                    {stats?.available_cats ?? '-'} Ekor
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-5 shadow-[var(--shadow-kmerch-card)]">
                  <p className="text-xs font-medium text-text-muted">Menunggu Pembayaran</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-status-reserved-text">
                    {stats?.pending_orders ?? '-'} Pesanan
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-5 shadow-[var(--shadow-kmerch-card)]">
                  <p className="text-xs font-medium text-text-muted">Siap Diambil di Toko</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-terracotta">
                    {stats?.ready_pickup_orders ?? '-'} Pesanan
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-5 shadow-[var(--shadow-kmerch-card)]">
                  <p className="text-xs font-medium text-text-muted">Total Selesai</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-charcoal">
                    {stats?.completed_orders ?? '-'} Pesanan
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-[var(--shadow-kmerch-card)]">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Pesanan Siap Diambil (Verifikasi Serah Terima)
                </h2>
                {loading ? (
                  <p className="mt-4 text-sm text-text-muted">Memuat pesanan...</p>
                ) : readyPickupOrders.length === 0 ? (
                  <p className="mt-4 text-sm text-text-muted">
                    Belum ada pesanan yang menunggu diambil di toko saat ini.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {readyPickupOrders.map((o) => (
                      <div
                        key={o.id}
                        className="flex flex-col justify-between gap-4 rounded-xl bg-surface-muted p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="font-display text-sm font-bold text-charcoal">
                            {o.order_code} • {o.customer_name} ({o.customer_whatsapp})
                          </p>
                          <p className="mt-0.5 text-xs text-text-muted">
                            Item: {o.items.map((i) => `${i.cat_name_snapshot} (${i.cat_breed_snapshot})`).join(', ')} •
                            Jadwal: {o.pickup_date}, {o.pickup_time}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-display text-sm font-bold text-terracotta">
                            {formatRupiah(o.total_amount_idr)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleConfirmPickup(o)}
                            className="inline-flex items-center gap-1.5 rounded-[10px] bg-terracotta px-4 py-2 font-display text-xs font-semibold text-white hover:bg-terracotta-hover"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Konfirmasi Sudah Diambil
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 2: CATS CRUD */}
          {tab === 'cats' && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {cats.map((cat) => (
                <div
                  key={cat.id}
                  className="flex flex-col rounded-2xl bg-white p-4 shadow-[var(--shadow-kmerch-card)]"
                >
                  <img
                    src={cat.primary_photo_url}
                    alt={cat.name}
                    className="aspect-[4/3] w-full rounded-xl object-cover"
                  />
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-charcoal">{cat.name}</h3>
                    <StatusBadge status={cat.status} />
                  </div>
                  <p className="mt-1 text-xs text-text-muted">
                    {cat.breed} • {cat.gender} • {formatAge(cat.age_months)}
                  </p>
                  <p className="mt-2 font-display text-base font-extrabold text-terracotta">
                    {formatRupiah(cat.price_idr)}
                  </p>
                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <button
                      type="button"
                      onClick={() => openEditCat(cat)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-charcoal px-3 py-2 font-display text-xs font-semibold text-white hover:bg-charcoal/90"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCat(cat)}
                      className="inline-flex items-center justify-center rounded-lg border border-border-warm px-3 py-2 text-xs font-semibold text-terracotta hover:bg-surface-muted"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-4 rounded-2xl bg-white p-6 shadow-[var(--shadow-kmerch-card)]">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="text"
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder="Cari Kode Pesanan, nama pembeli, atau WA..."
                    className="w-full rounded-lg border border-border-warm bg-surface-muted py-2.5 pr-3 pl-10 text-sm text-charcoal focus:border-terracotta focus:outline-none"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="rounded-lg border border-border-warm bg-surface-muted px-3.5 py-2.5 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="PENDING_PAYMENT">Menunggu Pembayaran</option>
                  <option value="PAID_READY_FOR_PICKUP">Siap Diambil</option>
                  <option value="COMPLETED">Selesai</option>
                  <option value="EXPIRED">Kedaluwarsa</option>
                  <option value="CANCELLED">Dibatalkan</option>
                </select>
              </div>

              <div className="space-y-3">
                {orders.length === 0 ? (
                  <p className="py-6 text-center text-sm text-text-muted">Tidak ada pesanan ditemukan.</p>
                ) : (
                  orders.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-col justify-between gap-4 rounded-xl bg-surface-muted p-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/orders/${o.order_code}`}
                            target="_blank"
                            className="font-mono text-sm font-bold text-terracotta hover:underline"
                          >
                            {o.order_code}
                          </Link>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-charcoal">
                            {o.status}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-charcoal">
                          {o.customer_name} • WA: {o.customer_whatsapp}
                        </p>
                        <p className="text-xs text-text-muted">
                          Kucing: {o.items.map((i) => i.cat_name_snapshot).join(', ')} • Jadwal:{' '}
                          {o.pickup_date}, {o.pickup_time} • Total:{' '}
                          <strong>{formatRupiah(o.total_amount_idr)}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {o.status === 'PAID_READY_FOR_PICKUP' && (
                          <button
                            type="button"
                            onClick={() => handleConfirmPickup(o)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-terracotta px-3.5 py-2 font-display text-xs font-semibold text-white hover:bg-terracotta-hover"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Konfirmasi Diambil
                          </button>
                        )}
                        {(o.status === 'PENDING_PAYMENT' || o.status === 'PAID_READY_FOR_PICKUP') && (
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(o)}
                            className="inline-flex items-center gap-1 rounded-lg border border-border-warm bg-white px-3 py-2 text-xs font-semibold text-charcoal hover:text-terracotta"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Batalkan
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: STORE SETTINGS */}
          {tab === 'store' && (
            <form
              onSubmit={handleSaveStore}
              className="max-w-2xl space-y-4 rounded-2xl bg-white p-6 shadow-[var(--shadow-kmerch-card)]"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-charcoal">Nama Toko</label>
                <input
                  type="text"
                  required
                  value={storeForm.store_name}
                  onChange={(e) => setStoreForm({ ...storeForm, store_name: e.target.value })}
                  className="w-full rounded-lg border border-border-warm bg-surface-muted px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-charcoal">
                  Alamat Pengambilan (Store Pickup)
                </label>
                <textarea
                  rows={2}
                  required
                  value={storeForm.address}
                  onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
                  className="w-full rounded-lg border border-border-warm bg-surface-muted px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-charcoal">
                    Jam Operasional
                  </label>
                  <input
                    type="text"
                    required
                    value={storeForm.operating_hours}
                    onChange={(e) => setStoreForm({ ...storeForm, operating_hours: e.target.value })}
                    className="w-full rounded-lg border border-border-warm bg-surface-muted px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-charcoal">
                    WhatsApp Toko
                  </label>
                  <input
                    type="text"
                    required
                    value={storeForm.whatsapp_number}
                    onChange={(e) => setStoreForm({ ...storeForm, whatsapp_number: e.target.value })}
                    className="w-full rounded-lg border border-border-warm bg-surface-muted px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-charcoal">
                  Instruksi Pengambilan (tampil di Nota)
                </label>
                <textarea
                  rows={3}
                  required
                  value={storeForm.pickup_instructions}
                  onChange={(e) =>
                    setStoreForm({ ...storeForm, pickup_instructions: e.target.value })
                  }
                  className="w-full rounded-lg border border-border-warm bg-surface-muted px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="rounded-[10px] bg-terracotta px-6 py-2.5 font-display text-sm font-semibold text-white hover:bg-terracotta-hover disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Pengaturan Toko'}
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Modal Tambah / Edit Kucing */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-border-warm pb-3">
              <h2 className="font-display text-xl font-extrabold text-charcoal">
                {editingCatId ? 'Edit Profil Kucing' : 'Tambah Kucing Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCat} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Nama Kucing *</label>
                  <input
                    type="text"
                    required
                    value={catForm.name}
                    onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                    className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Ras *</label>
                  <input
                    type="text"
                    required
                    value={catForm.breed}
                    onChange={(e) => setCatForm({ ...catForm, breed: e.target.value })}
                    placeholder="Persia, Anggora, Domestik..."
                    className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Usia (Bulan) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={catForm.age_months}
                    onChange={(e) => setCatForm({ ...catForm, age_months: Number(e.target.value) })}
                    className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Jenis Kelamin *</label>
                  <select
                    value={catForm.gender}
                    onChange={(e) =>
                      setCatForm({ ...catForm, gender: e.target.value as 'Jantan' | 'Betina' })
                    }
                    className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2 text-sm"
                  >
                    <option value="Betina">Betina</option>
                    <option value="Jantan">Jantan</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Warna Bulu *</label>
                  <input
                    type="text"
                    required
                    value={catForm.fur_color}
                    onChange={(e) => setCatForm({ ...catForm, fur_color: e.target.value })}
                    className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Harga (IDR) *</label>
                  <input
                    type="number"
                    min={1}
                    max={99999999999}
                    required
                    value={catForm.price_idr}
                    onChange={(e) => setCatForm({ ...catForm, price_idr: Number(e.target.value) })}
                    className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Status</label>
                  <select
                    value={catForm.status}
                    onChange={(e) =>
                      setCatForm({
                        ...catForm,
                        status: e.target.value as 'AVAILABLE' | 'RESERVED' | 'SOLD',
                      })
                    }
                    className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2 text-sm"
                  >
                    <option value="AVAILABLE">AVAILABLE (Tersedia)</option>
                    <option value="RESERVED">RESERVED (Sedang Dipesan)</option>
                    <option value="SOLD">SOLD (Terjual)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Upload Foto (Supabase Storage)</label>
                  <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-terracotta bg-[#FFF7F5] px-3 py-2 text-xs font-semibold text-terracotta hover:bg-surface-muted">
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Mengunggah...' : 'Pilih File (.webp/.jpg/.png)'}
                    <input
                      type="file"
                      accept="image/webp,image/jpeg,image/png"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">URL Foto Utama *</label>
                <input
                  type="text"
                  required
                  value={catForm.primary_photo_url}
                  onChange={(e) => setCatForm({ ...catForm, primary_photo_url: e.target.value })}
                  placeholder="Otomatis terisi saat upload, atau isi URL gambar"
                  className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Karakter / Temperamen *</label>
                <input
                  type="text"
                  required
                  value={catForm.temperament}
                  onChange={(e) => setCatForm({ ...catForm, temperament: e.target.value })}
                  className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Riwayat Vaksinasi & Kesehatan *
                </label>
                <input
                  type="text"
                  required
                  value={catForm.health_vaccination}
                  onChange={(e) => setCatForm({ ...catForm, health_vaccination: e.target.value })}
                  className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Deskripsi Tambahan</label>
                <textarea
                  rows={2}
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  className="w-full rounded-lg border border-border-warm bg-surface-muted px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="rounded-[10px] border border-border-warm px-4 py-2 text-sm font-semibold text-charcoal"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="rounded-[10px] bg-terracotta px-5 py-2 font-display text-sm font-semibold text-white hover:bg-terracotta-hover disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Kucing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
