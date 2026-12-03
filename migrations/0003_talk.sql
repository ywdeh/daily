-- What talking with the wisp cost each day (UTC, as Workers AI counts it), per account:
-- how many questions, and how many neurons they used.
CREATE TABLE talk (
	day TEXT NOT NULL,
	account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
	asked INTEGER NOT NULL,
	neurons REAL NOT NULL,
	PRIMARY KEY (day, account)
);
