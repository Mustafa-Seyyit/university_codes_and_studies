export const DATABASE_VERSION = 1;

export const schema = `
  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('infrastructure','electrical','internet','cleaning','equipment','other')),
    status TEXT NOT NULL CHECK (status IN ('pending','in_progress','resolved')),
    priority INTEGER NOT NULL CHECK (priority BETWEEN 1 AND 3),
    address TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    accuracy REAL,
    photos TEXT NOT NULL CHECK (json_valid(photos) AND json_type(photos) = 'array'),
    search_text TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    CHECK ((latitude IS NULL) = (longitude IS NULL)),
    CHECK (latitude BETWEEN -90 AND 90),
    CHECK (longitude BETWEEN -180 AND 180),
    CHECK (accuracy >= 0)
  );
  CREATE INDEX IF NOT EXISTS reports_by_date ON reports (created_at DESC, id DESC);
  CREATE INDEX IF NOT EXISTS reports_by_category ON reports (category, created_at DESC, id DESC);
  CREATE INDEX IF NOT EXISTS reports_by_status ON reports (status, created_at DESC, id DESC);
  CREATE INDEX IF NOT EXISTS reports_by_priority ON reports (priority DESC, created_at DESC, id DESC);
  CREATE INDEX IF NOT EXISTS reports_by_location ON reports (latitude, longitude) WHERE latitude IS NOT NULL;
  CREATE TABLE IF NOT EXISTS status_history (
    sequence INTEGER PRIMARY KEY,
    report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('pending','in_progress','resolved')),
    recorded_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS history_by_report ON status_history (report_id, sequence DESC);
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS media_removals (path TEXT PRIMARY KEY);
`;

export const insertReport = `
  INSERT INTO reports (id, title, description, category, status, priority, address,
    latitude, longitude, accuracy, photos, search_text, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`;

export const insertHistory = 'INSERT INTO status_history (report_id, status, recorded_at) VALUES (?, ?, ?)';
