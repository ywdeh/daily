// Accounts in the D1 database: the local copy (what `npm run dev` uses), or with
// --remote the live one.
//
//   npm run account -- list
//   npm run account -- add <name> [code]     code is generated when left out
//   npm run account -- code <name> [code]    new access code, signs them out everywhere
//   npm run account -- reset <name>          clears their saved state
//   npm run account -- remove <name> --yes   deletes the account for good
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hash_code, random_hex } from '../src/lib/server/passwords.js';

const wrangler = path.join(path.dirname(createRequire(import.meta.url).resolve('wrangler/package.json')), 'bin', 'wrangler.js');
const argv = process.argv.slice(2);
const remote = argv.includes('--remote');
const confirmed = argv.includes('--yes');
const [command, ...args] = argv.filter((a) => !a.startsWith('--'));
const where = remote ? 'the live database' : 'the local database';

function stop(message) {
	console.error(message);
	process.exit(1);
}

function query(sql) {
	const file = path.join(os.tmpdir(), `daily_${random_hex(6)}.sql`);
	fs.writeFileSync(file, sql);
	try {
		const source = /^SELECT\b/i.test(sql) ? ['--command', sql] : ['--file', file];
		const out = execFileSync(process.execPath, [wrangler, 'd1', 'execute', 'DB', remote ? '--remote' : '--local', '--json', ...source], { encoding: 'utf8' });
		return JSON.parse(out.slice(out.indexOf('['))).flatMap((r) => r.results ?? []);
	} catch (e) {
		stop(String(e.stderr || e.message).trim());
	} finally {
		fs.rmSync(file, { force: true });
	}
}

const quote = (s) => `'${String(s).replace(/'/g, "''")}'`;
const clean_name = (name) => String(name ?? '').trim().toLowerCase();
const new_code = () => random_hex(4);

function id_of(name) {
	const row = query(`SELECT id FROM accounts WHERE name = ${quote(clean_name(name))}`)[0];
	if (!row) stop(`no account named "${name}" in ${where}`);
	return row.id;
}

switch (command) {
	case 'list': {
		const rows = query('SELECT name, id FROM accounts ORDER BY created_at');
		if (!rows.length) console.log(`no accounts in ${where}`);
		for (const row of rows) console.log(`${row.name.padEnd(20)} ${row.id}`);
		break;
	}
	case 'add': {
		const name = clean_name(args[0]);
		const code = args[1] ?? new_code();
		if (!/^[a-z0-9]{1,40}$/.test(name)) stop('names are 1–40 english letters or numbers');
		if (code.length < 4) stop('codes are at least 4 characters');
		query(`INSERT INTO accounts (id, name, hash, created_at) VALUES (${quote(random_hex(6))}, ${quote(name)}, ${quote(await hash_code(code))}, ${Date.now()});`);
		console.log(`added "${name}" to ${where}, access code: ${code}`);
		break;
	}
	case 'code': {
		const id = id_of(args[0]);
		const code = args[1] ?? new_code();
		if (code.length < 4) stop('codes are at least 4 characters');
		query(`UPDATE accounts SET hash = ${quote(await hash_code(code))} WHERE id = ${quote(id)}; DELETE FROM sessions WHERE account = ${quote(id)};`);
		console.log(`new access code for "${clean_name(args[0])}": ${code}`);
		break;
	}
	case 'reset': {
		query(`DELETE FROM states WHERE account = ${quote(id_of(args[0]))};`);
		console.log(`cleared the saved state of "${clean_name(args[0])}"`);
		break;
	}
	case 'remove': {
		if (!confirmed) stop(`this deletes "${args[0]}" for good. add --yes to go ahead`);
		query(`DELETE FROM accounts WHERE id = ${quote(id_of(args[0]))};`);
		console.log(`removed "${clean_name(args[0])}" from ${where}`);
		break;
	}
	default:
		stop('commands: list, add, code, reset, remove. add --remote for the live database');
}
