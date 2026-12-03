-- The app's saved state, one row per account. Replaces `hubs`, which is left as it was.
CREATE TABLE states (
	account TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
	data TEXT NOT NULL,
	rev INTEGER NOT NULL,
	updated_at INTEGER NOT NULL
);
