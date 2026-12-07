-- KMerch MVP Initial Database Schema (PostgreSQL 17 / Supabase)
-- Aligned with design/02_Database_ERD.md

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Admins
CREATE TABLE IF NOT EXISTS admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(150) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Cats (Unique stock: 1 row = 1 cat)
CREATE TABLE IF NOT EXISTS cats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) UNIQUE NOT NULL,
    breed VARCHAR(80) NOT NULL,
    age_months INT NOT NULL CHECK (age_months >= 1),
    gender VARCHAR(20) NOT NULL CHECK (gender IN ('Jantan', 'Betina')),
    fur_color VARCHAR(100) NOT NULL,
    temperament TEXT NOT NULL,
    health_vaccination TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price_idr BIGINT NOT NULL CHECK (price_idr > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'RESERVED', 'SOLD')),
    reserved_until TIMESTAMPTZ NULL,
    primary_photo_url TEXT NOT NULL,
    gallery_urls TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cats_status ON cats (status);
CREATE INDEX IF NOT EXISTS idx_cats_breed ON cats (breed);
CREATE INDEX IF NOT EXISTS idx_cats_price ON cats (price_idr);

-- 3. Orders (Guest Checkout + Store Pickup + Midtrans Snap)
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_code VARCHAR(30) UNIQUE NOT NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_whatsapp VARCHAR(30) NOT NULL,
    customer_email VARCHAR(150) NULL,
    pickup_date DATE NOT NULL,
    pickup_time VARCHAR(15) NOT NULL,
    total_amount_idr BIGINT NOT NULL CHECK (total_amount_idr > 0),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (
        status IN ('PENDING_PAYMENT', 'PAID_READY_FOR_PICKUP', 'COMPLETED', 'EXPIRED', 'CANCELLED')
    ),
    midtrans_snap_token VARCHAR(255) NULL,
    midtrans_redirect_url TEXT NULL,
    midtrans_transaction_id VARCHAR(100) NULL,
    midtrans_payment_type VARCHAR(50) NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    paid_at TIMESTAMPTZ NULL,
    picked_up_at TIMESTAMPTZ NULL,
    confirmed_by_admin_id UUID NULL REFERENCES admins(id) ON DELETE SET NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_status_expires ON orders (status, expires_at);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);

-- 4. Order Items (Multi-cat cart + Receipt Snapshot)
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    cat_id UUID NOT NULL REFERENCES cats(id) ON DELETE RESTRICT,
    cat_name_snapshot VARCHAR(100) NOT NULL,
    cat_breed_snapshot VARCHAR(80) NOT NULL,
    price_idr_snapshot BIGINT NOT NULL CHECK (price_idr_snapshot > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_order_items_order_cat UNIQUE (order_id, cat_id)
);

-- 5. Store Settings (Single-row store pickup info)
CREATE TABLE IF NOT EXISTS store_settings (
    id INT PRIMARY KEY CHECK (id = 1),
    store_name VARCHAR(120) NOT NULL,
    address TEXT NOT NULL,
    operating_hours VARCHAR(120) NOT NULL,
    whatsapp_number VARCHAR(30) NOT NULL,
    pickup_instructions TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_admins_updated_at ON admins;
CREATE TRIGGER trg_admins_updated_at BEFORE UPDATE ON admins FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_cats_updated_at ON cats;
CREATE TRIGGER trg_cats_updated_at BEFORE UPDATE ON cats FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON orders;
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON store_settings;
CREATE TRIGGER trg_store_settings_updated_at BEFORE UPDATE ON store_settings FOR EACH ROW EXECUTE FUNCTION set_updated_at();
