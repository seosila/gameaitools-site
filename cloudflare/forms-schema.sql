CREATE TABLE IF NOT EXISTS submissions (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, language TEXT NOT NULL, kind TEXT NOT NULL, order_reference TEXT UNIQUE, website_key TEXT, fingerprint TEXT NOT NULL, review_status TEXT NOT NULL, duplicate_of TEXT, product_json TEXT NOT NULL, details_json TEXT NOT NULL, email_status TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS submission_contacts (submission_id TEXT PRIMARY KEY REFERENCES submissions(id) ON DELETE CASCADE, name TEXT NOT NULL, email TEXT NOT NULL, privacy_acknowledged TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS form_rate (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS submissions_fingerprint ON submissions(fingerprint);
CREATE INDEX IF NOT EXISTS submissions_website ON submissions(website_key);
CREATE INDEX IF NOT EXISTS form_rate_expiry ON form_rate(expires_at);
