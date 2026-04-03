-- ============================================================
-- Property Management Brain — PostgreSQL Schema
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------
-- PROPERTIES
-- ------------------------------------------------------------
CREATE TABLE properties (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  address       TEXT        NOT NULL,
  city          TEXT        NOT NULL,
  state         TEXT        NOT NULL,
  zip_code      TEXT        NOT NULL,
  owner_name    TEXT        NOT NULL,
  owner_email   TEXT        NOT NULL,
  owner_phone   TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- TENANTS
-- ------------------------------------------------------------
CREATE TABLE tenants (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id   UUID        REFERENCES properties(id) ON DELETE SET NULL,
  name          TEXT        NOT NULL,
  email         TEXT        NOT NULL UNIQUE,
  phone         TEXT,
  unit_number   TEXT,
  lease_start   DATE,
  lease_end     DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- SERVICE PROVIDERS (Suppliers)
-- ------------------------------------------------------------
CREATE TABLE service_providers (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT        NOT NULL,
  -- e.g. 'Plumber' | 'Electrician' | 'HVAC Technician' | 'Handyman'
  category      TEXT        NOT NULL,
  email         TEXT        NOT NULL,
  phone         TEXT,
  is_available  BOOLEAN     NOT NULL DEFAULT TRUE,
  rating        NUMERIC(3,2) CHECK (rating >= 0 AND rating <= 5),
  hourly_rate   NUMERIC(10,2),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- TICKETS  (repair/maintenance requests)
-- ------------------------------------------------------------
CREATE TABLE tickets (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID        REFERENCES tenants(id) ON DELETE SET NULL,
  property_id     UUID        REFERENCES properties(id) ON DELETE SET NULL,
  provider_id     UUID        REFERENCES service_providers(id) ON DELETE SET NULL,

  title           TEXT        NOT NULL,
  description     TEXT        NOT NULL,
  -- AI-classified trade category
  category        TEXT,
  -- open | in_progress | scheduled | closed
  status          TEXT        NOT NULL DEFAULT 'open',
  -- low | medium | high | urgent
  priority        TEXT        NOT NULL DEFAULT 'medium',

  -- Array of photo/attachment URLs (stored as JSONB for flexibility)
  photo_urls      JSONB       NOT NULL DEFAULT '[]',

  budget          NUMERIC(10,2),
  scheduled_date  TIMESTAMPTZ,
  resolved_at     TIMESTAMPTZ,

  -- Summary produced by the AI agent
  ai_summary      TEXT,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-update updated_at on every row change
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tickets_updated_at
  BEFORE UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ------------------------------------------------------------
-- MESSAGES  (full chat history per ticket)
-- ------------------------------------------------------------
CREATE TABLE messages (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id   UUID        REFERENCES tickets(id) ON DELETE CASCADE,
  tenant_id   UUID        REFERENCES tenants(id) ON DELETE SET NULL,
  -- 'user' | 'assistant' | 'system'
  role        TEXT        NOT NULL,
  content     TEXT        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- USEFUL INDEXES
-- ------------------------------------------------------------
CREATE INDEX idx_tickets_tenant    ON tickets(tenant_id);
CREATE INDEX idx_tickets_status    ON tickets(status);
CREATE INDEX idx_tickets_provider  ON tickets(provider_id);
CREATE INDEX idx_messages_ticket   ON messages(ticket_id);
CREATE INDEX idx_tenants_property  ON tenants(property_id);
CREATE INDEX idx_providers_cat     ON service_providers(category);
CREATE INDEX idx_providers_avail   ON service_providers(is_available);

-- ------------------------------------------------------------
-- SEED DATA  (for development / demo)
-- ------------------------------------------------------------
INSERT INTO properties (address, city, state, zip_code, owner_name, owner_email)
VALUES
  ('123 Maple Street', 'Austin', 'TX', '78701', 'Sarah Connor', 'sarah@landlord.com'),
  ('456 Oak Avenue',   'Austin', 'TX', '78702', 'John Reese',   'john@landlord.com');

INSERT INTO tenants (property_id, name, email, phone, unit_number)
SELECT id, 'Alex Rivera', 'alex@tenant.com', '555-111-2222', 'Apt 1A'
FROM properties WHERE address = '123 Maple Street';

INSERT INTO service_providers (name, category, email, phone, is_available, rating, hourly_rate)
VALUES
  ('Mike''s Plumbing',     'Plumber',          'mike@plumbing.com',    '555-234-5678', TRUE,  4.8, 95.00),
  ('Bright Spark Electric','Electrician',       'info@brightspark.com', '555-345-6789', TRUE,  4.9, 110.00),
  ('Cool Air HVAC',        'HVAC Technician',   'cool@airhvac.com',     '555-456-7890', FALSE, 4.7, 120.00),
  ('Fix-It-All Handyman',  'Handyman',          'fix@itall.com',        '555-567-8901', TRUE,  4.6, 75.00);
