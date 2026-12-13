-- Legado na Pele — banco D1 (SQLite)

CREATE TABLE IF NOT EXISTS portfolio_items (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL,
  category   TEXT NOT NULL CHECK (category IN ('lettering','realismo','boldline','cicatrizadas')),
  image_key  TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_portfolio_category_created ON portfolio_items (category, created_at);
CREATE INDEX IF NOT EXISTS idx_portfolio_created ON portfolio_items (created_at);

CREATE TABLE IF NOT EXISTS quotes (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  whatsapp    TEXT NOT NULL,
  style       TEXT NOT NULL,
  body_part   TEXT NOT NULL,
  size        TEXT NOT NULL,
  description TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'novo' CHECK (status IN ('novo','respondido','fechado')),
  created_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_quotes_created ON quotes (created_at);

CREATE TABLE IF NOT EXISTS quote_references (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_id  TEXT NOT NULL REFERENCES quotes (id) ON DELETE CASCADE,
  image_key TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_refs_quote ON quote_references (quote_id);

-- Limite de tentativas (login e formulário público)
CREATE TABLE IF NOT EXISTS rate_limits (
  key      TEXT PRIMARY KEY,
  count    INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
