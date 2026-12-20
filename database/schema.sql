CREATE TABLE IF NOT EXISTS cards (
  id SERIAL PRIMARY KEY,
  name VARCHAR(60) UNIQUE NOT NULL CHECK (btrim(name) <> ''),
  category VARCHAR(40) NOT NULL CHECK (btrim(category) <> ''),
  benefit VARCHAR(150) NOT NULL CHECK (btrim(benefit) <> ''),
  fee INTEGER NOT NULL CHECK (fee BETWEEN 0 AND 1000000),
  image VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS transfers (
  id SERIAL PRIMARY KEY,
  request_id UUID UNIQUE NOT NULL,
  wallet UUID NOT NULL,
  direction VARCHAR(12) NOT NULL CHECK (direction IN ('orbita','external','abroad','own')),
  source VARCHAR(10) NOT NULL CHECK (source IN ('card','deposit')),
  recipient VARCHAR(100) NOT NULL CHECK (btrim(recipient) <> ''),
  amount INTEGER NOT NULL CHECK (amount BETWEEN 1 AND 845000),
  fee INTEGER NOT NULL CHECK (fee >= 0),
  message VARCHAR(300) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (direction = 'own' OR source = 'card')
);
CREATE INDEX IF NOT EXISTS transfers_wallet_idx ON transfers (wallet, id);
