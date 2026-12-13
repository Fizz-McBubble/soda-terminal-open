CREATE TABLE IF NOT EXISTS sponsor_orders (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL CHECK (channel IN ('alipay', 'wechat', 'patreon')),
  merchant TEXT NOT NULL,
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  currency TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'confirmed', 'refunded')),
  receipt_ref TEXT,
  created_at TEXT NOT NULL,
  confirmed_at TEXT,
  refunded_at TEXT,
  UNIQUE (channel, merchant, receipt_ref)
);

CREATE TABLE IF NOT EXISTS sponsor_cards (
  serial INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL UNIQUE REFERENCES sponsor_orders(id),
  claim_revision INTEGER NOT NULL DEFAULT 1 CHECK (claim_revision > 0),
  callsign TEXT,
  signed_at TEXT
);

-- Additive migration. Existing receipts and serial numbers are never rewritten.
CREATE TABLE IF NOT EXISTS sponsor_shop_access (
  order_id TEXT PRIMARY KEY REFERENCES sponsor_orders(id),
  product_id TEXT NOT NULL
);
