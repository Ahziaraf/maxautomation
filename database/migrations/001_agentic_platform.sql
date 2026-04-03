-- ============================================================
-- Agentic Operations Platform — Migration 001
-- Run this against the existing schema.sql database
-- ============================================================

-- ------------------------------------------------------------
-- 1. SUPPLIERS TABLE — add scheduling + specialization data
-- ------------------------------------------------------------
ALTER TABLE service_providers
  ADD COLUMN IF NOT EXISTS next_available    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS calendar_slots    JSONB NOT NULL DEFAULT '[]',
  -- e.g. [{"day":"Tuesday","time":"14:00"},{"day":"Thursday","time":"09:00"}]
  ADD COLUMN IF NOT EXISTS specializations   TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS access_token      TEXT UNIQUE; -- UUID link for portal login

-- Seed calendar slots on existing rows
UPDATE service_providers SET
  next_available  = NOW() + INTERVAL '2 days',
  calendar_slots  = '[
    {"day":"Tuesday","date_offset":2,"time":"14:00"},
    {"day":"Thursday","date_offset":4,"time":"09:00"},
    {"day":"Friday","date_offset":5,"time":"11:00"}
  ]',
  access_token    = gen_random_uuid()::text;

-- ------------------------------------------------------------
-- 2. TICKETS TABLE — completion workflow fields
-- ------------------------------------------------------------
ALTER TABLE tickets
  ADD COLUMN IF NOT EXISTS completion_notes    TEXT,
  ADD COLUMN IF NOT EXISTS final_cost          NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS completion_photo_urls JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS completed_by        UUID REFERENCES service_providers(id),
  ADD COLUMN IF NOT EXISTS proposed_slot       TIMESTAMPTZ,   -- AI proposed time
  ADD COLUMN IF NOT EXISTS tenant_confirmed    BOOLEAN DEFAULT FALSE;

-- ------------------------------------------------------------
-- 3. TENANTS TABLE — screening fields
-- ------------------------------------------------------------
ALTER TABLE tenants
  ADD COLUMN IF NOT EXISTS monthly_income    NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS has_pets          BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS desired_move_in   DATE,
  ADD COLUMN IF NOT EXISTS screening_status  TEXT NOT NULL DEFAULT 'pending',
  -- 'pending' | 'qualified' | 'waitlisted'
  ADD COLUMN IF NOT EXISTS viewing_link      TEXT,
  ADD COLUMN IF NOT EXISTS screening_notes   TEXT;

-- ------------------------------------------------------------
-- 4. BILLS TABLE  (new)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bills (
  id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id   UUID         REFERENCES properties(id) ON DELETE CASCADE,
  -- 'HOA' | 'Property Tax' | 'Municipal Fee' | 'Utility' | 'Insurance'
  type          TEXT         NOT NULL,
  description   TEXT         NOT NULL,
  amount        NUMERIC(10,2) NOT NULL,
  due_date      DATE         NOT NULL,
  paid_at       TIMESTAMPTZ,
  -- 'pending' | 'due_soon' | 'overdue' | 'paid'
  status        TEXT         NOT NULL DEFAULT 'pending',
  alerted_at    TIMESTAMPTZ,  -- when owner was last notified
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bills_property ON bills(property_id);
CREATE INDEX IF NOT EXISTS idx_bills_status   ON bills(status);
CREATE INDEX IF NOT EXISTS idx_bills_due_date ON bills(due_date);

-- ------------------------------------------------------------
-- 5. EXPENSE REPORTS TABLE  (new)  — financial audit log
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expense_reports (
  id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id   UUID         REFERENCES properties(id) ON DELETE SET NULL,
  bill_id       UUID         REFERENCES bills(id)       ON DELETE SET NULL,
  ticket_id     UUID         REFERENCES tickets(id)     ON DELETE SET NULL,
  -- 'bill_due' | 'bill_paid' | 'repair_completed' | 'maintenance'
  type          TEXT         NOT NULL,
  amount        NUMERIC(10,2) NOT NULL,
  description   TEXT,
  reported_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expense_property ON expense_reports(property_id);
CREATE INDEX IF NOT EXISTS idx_expense_type     ON expense_reports(type);

-- ------------------------------------------------------------
-- 6. SEED — demo bills for the existing property
-- ------------------------------------------------------------
INSERT INTO bills (property_id, type, description, amount, due_date, status)
SELECT
  id,
  unnest(ARRAY['HOA', 'Property Tax', 'Municipal Fee']),
  unnest(ARRAY['Monthly HOA Fee', 'Q2 Property Tax Installment', 'City Waste Management Fee']),
  unnest(ARRAY[350.00, 1200.00, 85.00]),
  unnest(ARRAY[
    (CURRENT_DATE + INTERVAL '5 days')::DATE,
    (CURRENT_DATE + INTERVAL '12 days')::DATE,
    (CURRENT_DATE + INTERVAL '3 days')::DATE
  ]),
  'pending'
FROM properties
WHERE address = '123 Maple Street'
LIMIT 1;
