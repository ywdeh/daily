-- Accounts and sign-ins. `hash` is "pbkdf2$<iterations>$<salt hex>$<hash hex>",
-- or "scrypt$<salt hex>$<hash hex>" for codes brought over from the old file storage
-- (those switch to pbkdf2 on the next sign-in).
CREATE TABLE accounts (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL UNIQUE,
	hash TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	last_seen INTEGER NOT NULL DEFAULT 0
);

-- Only hashes of session tokens are stored.
CREATE TABLE sessions (
	token TEXT PRIMARY KEY,
	account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
	exp INTEGER NOT NULL
);
CREATE INDEX sessions_account ON sessions(account);

-- One hub per account: the whole state as JSON, with a revision so two tabs
-- (or two devices) never overwrite each other.
CREATE TABLE hubs (
	account TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
	data TEXT NOT NULL,
	rev INTEGER NOT NULL,
	updated_at INTEGER NOT NULL
);

-- Wrong access codes per address, for the lockout.
CREATE TABLE misses (
	ip TEXT PRIMARY KEY,
	count INTEGER NOT NULL,
	last INTEGER NOT NULL
);

-- Pronunciation audio, fetched once per phrase.
CREATE TABLE speech (
	key TEXT PRIMARY KEY,
	audio BLOB NOT NULL
);
