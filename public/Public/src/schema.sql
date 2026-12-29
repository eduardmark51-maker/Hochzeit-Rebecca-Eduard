CREATE TABLE IF NOT EXISTS rsvps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  attending INTEGER NOT NULL CHECK (attending IN (0,1)),
  song_title TEXT,
  song_artist TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
