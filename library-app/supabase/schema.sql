-- L2L Library Management System — Supabase Schema
-- Run this in your Supabase SQL editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── SEQUENCES for human-readable codes ───────────────────────────────────────
CREATE SEQUENCE IF NOT EXISTS book_seq START 1;
CREATE SEQUENCE IF NOT EXISTS learner_seq START 1;
CREATE SEQUENCE IF NOT EXISTS transaction_seq START 1;

-- ─── SCHOOLS ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS schools (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name         TEXT NOT NULL UNIQUE,
  location     TEXT,
  district     TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ─── STAFF (Community Champions / Librarians) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS staff (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name         TEXT NOT NULL,
  role         TEXT DEFAULT 'champion',   -- champion, librarian, supervisor
  school_id    UUID REFERENCES schools(id) ON DELETE SET NULL,
  phone        TEXT,
  auth_user_id UUID UNIQUE,               -- links to Supabase auth.users
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ─── BOOKS ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS books (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  book_code       TEXT UNIQUE NOT NULL DEFAULT ('BK' || LPAD(nextval('book_seq')::TEXT, 4, '0')),
  isbn            TEXT,
  title           TEXT NOT NULL,
  author          TEXT,
  publisher       TEXT,
  language        TEXT DEFAULT 'English',
  category        TEXT,                   -- Fiction, Science, Math, Health, etc.
  reading_level   TEXT,                   -- Beginner, Letter, Word, Paragraph, Story (matches TaRL!)
  total_copies    INTEGER DEFAULT 1,
  available_copies INTEGER DEFAULT 1,
  cost            DECIMAL(10,2),
  source          TEXT DEFAULT 'Donated', -- Purchased, Donated
  school_id       UUID REFERENCES schools(id) ON DELETE SET NULL,
  status          TEXT DEFAULT 'available', -- available, borrowed, lost, damaged
  date_added      DATE DEFAULT CURRENT_DATE,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── LEARNERS ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS learners (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  learner_code         TEXT UNIQUE NOT NULL DEFAULT ('ST' || LPAD(nextval('learner_seq')::TEXT, 4, '0')),
  name                 TEXT NOT NULL,
  gender               TEXT,              -- Male, Female
  age                  INTEGER,
  grade                TEXT,
  school_id            UUID REFERENCES schools(id) ON DELETE SET NULL,
  tarl_literacy_level  TEXT,              -- Beginner, Letter, Word, Paragraph, Story
  tarl_numeracy_level  TEXT,              -- Beginner, Addition, Subtraction, Multiplication, Division
  community            TEXT,
  registration_date    DATE DEFAULT CURRENT_DATE,
  is_active            BOOLEAN DEFAULT TRUE,
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TRANSACTIONS (Borrowing Records) ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_code    TEXT UNIQUE NOT NULL DEFAULT ('T' || LPAD(nextval('transaction_seq')::TEXT, 5, '0')),
  learner_id          UUID NOT NULL REFERENCES learners(id) ON DELETE RESTRICT,
  book_id             UUID NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
  staff_id            UUID REFERENCES staff(id) ON DELETE SET NULL,
  checkout_date       DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date            DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '14 days'),
  return_date         DATE,
  status              TEXT DEFAULT 'borrowed', -- borrowed, returned, overdue, lost
  book_condition_out  TEXT DEFAULT 'good',     -- good, fair, poor
  book_condition_in   TEXT,                    -- condition when returned
  is_lost             BOOLEAN DEFAULT FALSE,
  is_damaged          BOOLEAN DEFAULT FALSE,
  fine_amount         DECIMAL(10,2),
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ATTENDANCE (Library visit log) ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS attendance (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  learner_id   UUID NOT NULL REFERENCES learners(id) ON DELETE RESTRICT,
  staff_id     UUID REFERENCES staff(id) ON DELETE SET NULL,
  visit_date   DATE NOT NULL DEFAULT CURRENT_DATE,
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(learner_id, visit_date)
);

-- ─── INDEXES for performance ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_books_school    ON books(school_id);
CREATE INDEX IF NOT EXISTS idx_books_level     ON books(reading_level);
CREATE INDEX IF NOT EXISTS idx_books_status    ON books(status);
CREATE INDEX IF NOT EXISTS idx_learners_school ON learners(school_id);
CREATE INDEX IF NOT EXISTS idx_learners_name   ON learners(name);
CREATE INDEX IF NOT EXISTS idx_txn_learner     ON transactions(learner_id);
CREATE INDEX IF NOT EXISTS idx_txn_book        ON transactions(book_id);
CREATE INDEX IF NOT EXISTS idx_txn_status      ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_txn_due         ON transactions(due_date);
CREATE INDEX IF NOT EXISTS idx_attendance_date    ON attendance(visit_date);
CREATE INDEX IF NOT EXISTS idx_attendance_learner ON attendance(learner_id);

-- ─── VIEWS ────────────────────────────────────────────────────────────────────

-- Active loans with learner + book details
CREATE OR REPLACE VIEW active_loans AS
SELECT
  t.id,
  t.transaction_code,
  t.checkout_date,
  t.due_date,
  t.status,
  t.is_lost,
  t.is_damaged,
  CASE WHEN t.due_date < CURRENT_DATE AND t.return_date IS NULL
       THEN CURRENT_DATE - t.due_date ELSE 0 END AS days_overdue,
  l.learner_code,
  l.name        AS learner_name,
  l.school_id   AS learner_school_id,
  b.book_code,
  b.title       AS book_title,
  b.reading_level,
  b.category,
  s.name        AS school_name
FROM transactions t
JOIN learners l ON t.learner_id = l.id
JOIN books    b ON t.book_id    = b.id
LEFT JOIN schools s ON l.school_id = s.id
WHERE t.return_date IS NULL;

-- School-level library stats
CREATE OR REPLACE VIEW school_library_stats AS
SELECT
  s.id          AS school_id,
  s.name        AS school_name,
  COUNT(DISTINCT b.id)                                           AS total_books,
  COALESCE(SUM(b.available_copies), 0)                          AS available_books,
  COALESCE(SUM(b.total_copies - b.available_copies), 0)         AS borrowed_books,
  COUNT(DISTINCT l.id)                                          AS registered_learners,
  COUNT(DISTINCT CASE WHEN t.return_date IS NULL THEN t.learner_id END) AS active_borrowers
FROM schools s
LEFT JOIN books    b ON b.school_id = s.id
LEFT JOIN learners l ON l.school_id = s.id
LEFT JOIN transactions t ON t.learner_id = l.id
GROUP BY s.id, s.name;

-- Learner reading activity — for TaRL linkage
CREATE OR REPLACE VIEW learner_reading_activity AS
SELECT
  l.id             AS learner_id,
  l.learner_code,
  l.name           AS learner_name,
  l.tarl_literacy_level,
  l.tarl_numeracy_level,
  s.name           AS school_name,
  COUNT(t.id)                                          AS total_borrows,
  COUNT(CASE WHEN t.return_date IS NOT NULL THEN 1 END) AS books_returned,
  COUNT(CASE WHEN t.return_date IS NULL THEN 1 END)    AS currently_borrowed,
  MAX(t.checkout_date)                                 AS last_borrow_date
FROM learners l
LEFT JOIN schools     s ON l.school_id = s.id
LEFT JOIN transactions t ON t.learner_id = l.id
GROUP BY l.id, l.learner_code, l.name, l.tarl_literacy_level, l.tarl_numeracy_level, s.name;

-- ─── ROW LEVEL SECURITY ───────────────────────────────────────────────────────
ALTER TABLE schools      ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff        ENABLE ROW LEVEL SECURITY;
ALTER TABLE books        ENABLE ROW LEVEL SECURITY;
ALTER TABLE learners     ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance   ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read + write (tighten per-school later)
CREATE POLICY "auth_read_schools"      ON schools      FOR ALL TO authenticated USING (true);
CREATE POLICY "auth_read_staff"        ON staff        FOR ALL TO authenticated USING (true);
CREATE POLICY "auth_read_books"        ON books        FOR ALL TO authenticated USING (true);
CREATE POLICY "auth_read_learners"     ON learners     FOR ALL TO authenticated USING (true);
CREATE POLICY "auth_read_transactions" ON transactions FOR ALL TO authenticated USING (true);
CREATE POLICY "auth_attendance"        ON attendance   FOR ALL TO authenticated USING (true);

-- ─── FUNCTIONS for atomic copy counting ──────────────────────────────────────

CREATE OR REPLACE FUNCTION decrement_book_copies(book_id UUID)
RETURNS void AS $$
  UPDATE books
  SET available_copies = GREATEST(0, available_copies - 1),
      status = CASE WHEN available_copies - 1 <= 0 THEN 'borrowed' ELSE status END
  WHERE id = book_id;
$$ LANGUAGE sql;

CREATE OR REPLACE FUNCTION increment_book_copies(book_id UUID)
RETURNS void AS $$
  UPDATE books
  SET available_copies = LEAST(total_copies, available_copies + 1),
      status = 'available'
  WHERE id = book_id AND status != 'lost';
$$ LANGUAGE sql;

-- ─── SEED DATA — Schools ──────────────────────────────────────────────────────
INSERT INTO schools (name, location, district) VALUES
  ('Chisomo Primary', 'Lilongwe', 'Lilongwe'),
  ('Chatata CDSS',    'Kasungu',  'Kasungu'),
  ('Kawale Primary',  'Lilongwe', 'Lilongwe')
ON CONFLICT (name) DO NOTHING;
