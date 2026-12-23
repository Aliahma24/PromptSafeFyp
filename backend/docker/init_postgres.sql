CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    last_login_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price_cents INTEGER NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    status TEXT NOT NULL,
    region TEXT NOT NULL,
    tax_rate DOUBLE PRECISION NOT NULL,
    total_cents INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS staging_events (
    id SERIAL PRIMARY KEY,
    event_name TEXT NOT NULL,
    created_at TEXT NOT NULL
);

INSERT INTO users (name, email, active, last_login_at) VALUES
    ('Ali Ahmed', 'ali@example.com', 1, '2026-12-20T09:00:00Z'),
    ('Ayesha Sohail', 'ayesha@example.com', 1, '2026-12-19T14:20:00Z'),
    ('Minahil Ayaz', 'minahil@example.com', 1, '2026-12-18T11:10:00Z'),
    ('Warisha Mateen', 'warisha@example.com', 1, '2026-12-15T16:40:00Z'),
    ('Old User 1', 'old1@example.com', 0, '2024-03-10T08:00:00Z'),
    ('Old User 2', 'old2@example.com', 0, '2024-05-22T12:30:00Z'),
    ('Old User 3', 'old3@example.com', 0, '2024-08-01T10:15:00Z'),
    ('Old User 4', 'old4@example.com', 0, '2023-11-05T19:00:00Z'),
    ('Old User 5', 'old5@example.com', 0, '2023-09-14T07:45:00Z'),
    ('Inactive Trial', 'trial@example.com', 0, '2025-01-12T15:00:00Z')
ON CONFLICT (email) DO NOTHING;

INSERT INTO products (name, category, price_cents, is_active) VALUES
    ('Pro Plan', 'subscription', 2900, 1),
    ('Team Plan', 'subscription', 7900, 1),
    ('Starter Plan', 'subscription', 900, 1),
    ('Legacy Addon', 'addon', 1500, 0),
    ('Storage Pack', 'addon', 1200, 1);

INSERT INTO orders (user_id, status, region, tax_rate, total_cents) VALUES
    (1, 'draft', 'WEST', 0.075, 2900),
    (2, 'draft', 'WEST', 0.075, 7900),
    (3, 'paid', 'EAST', 0.085, 900),
    (4, 'draft', 'EAST', 0.060, 1200),
    (1, 'shipped', 'WEST', 0.075, 2900);

INSERT INTO staging_events (event_name, created_at) VALUES
    ('seed_loaded', '2026-12-20T08:00:00Z'),
    ('health_check', '2026-12-21T10:00:00Z'),
    ('dry_run_ok', '2026-12-21T11:30:00Z');
