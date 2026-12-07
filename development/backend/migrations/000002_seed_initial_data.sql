-- Seed initial store settings and 3 starter cats (Caca, Cici, Adi)
-- Idempotent: safe to re-run

INSERT INTO store_settings (id, store_name, address, operating_hours, whatsapp_number, pickup_instructions)
VALUES (
    1,
    'KMerch Kitty House',
    'Jl. Melati No. 28, Kec. Menteng, Jakarta Pusat 10310',
    'Senin – Minggu, 09.00 – 19.00 WIB',
    '0812-3456-7890',
    'Harap membawa pet carrier (keranjang kucing) saat pengambilan dan menunjukkan Kode Pesanan / Nota Pembayaran kepada staf KMerch.'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO cats (name, slug, breed, age_months, gender, fur_color, temperament, health_vaccination, description, price_idr, status, primary_photo_url, gallery_urls)
VALUES
(
    'Caca',
    'caca-persia',
    'Persia',
    6,
    'Betina',
    'Putih Krim (Bicolor)',
    'Manja, tenang, suka digendong, cocok untuk keluarga dan lingkungan indoor.',
    'Vaksin F3 (dosis 1 & 2 lengkap), obat cacing rutin, bebas jamur & kutu.',
    'Caca adalah kucing Persia berbulu lebat dan lembut dengan karakter sangat jinak. Terbiasa menggunakan litter box dan makan dry food premium.',
    2500000,
    'AVAILABLE',
    '/images/caca.webp',
    ARRAY[]::TEXT[]
),
(
    'Cici',
    'cici-anggora',
    'Anggora',
    8,
    'Betina',
    'Putih Bersih',
    'Aktif, lincah, ramah dengan orang baru, suka bermain bulu ayam.',
    'Vaksin F3 lengkap, obat cacing rutin, sehat aktif, buku vaksin tersedia.',
    'Cici memiliki mata odd-eye yang cantik dan bulu putih bersih terawat. Sangat responsif dipanggil dan senang berinteraksi.',
    1850000,
    'AVAILABLE',
    '/images/cici.webp',
    ARRAY[]::TEXT[]
),
(
    'Adi',
    'adi-domestik',
    'Domestik (Kampung)',
    5,
    'Jantan',
    'Cokelat Tabby',
    'Ceria, mandiri, cerdas, mudah beradaptasi, nafsu makan sangat baik.',
    'Vaksin F3 dosis 1, sudah obat cacing & vitamin rutin, sehat lincah.',
    'Adi adalah kucing domestik tabby yang gagah, sangat sehat, dan cepat akrab dengan lingkungan rumah baru.',
    350000,
    'AVAILABLE',
    '/images/adi.webp',
    ARRAY[]::TEXT[]
)
ON CONFLICT (slug) DO NOTHING;
