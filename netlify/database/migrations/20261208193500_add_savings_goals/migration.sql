CREATE TABLE IF NOT EXISTS savings_goals (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL DEFAULT 1 REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_amount NUMERIC(14, 2) NOT NULL CHECK (target_amount > 0),
  saved_amount NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (saved_amount >= 0),
  deadline DATE,
  color TEXT NOT NULL DEFAULT '#10b981',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_savings_goals_user_id ON savings_goals(user_id);

INSERT INTO savings_goals (user_id, title, target_amount, saved_amount, deadline, color)
VALUES
  (1, 'MacBook Pro (Ish uchun)', 15000000, 7500000, CURRENT_DATE + INTERVAL '90 days', '#8b5cf6'),
  (1, 'Samarqand sayohati', 2500000, 900000, CURRENT_DATE + INTERVAL '45 days', '#10b981');
