// Manage accounts in the D1 database. Works on the local copy (what `npm run dev`
// uses) unless you add --remote, which changes the live site.
//
//   npm run account -- list
//   npm run account -- add <name> [code]        code is generated when left out
//   npm run account -- code <name> [code]       new access code, signs them out everywhere
//   npm run account -- rename <name> <new name>
//   npm run account -- reset <name>... | --all  wipes their hub (account and code stay)
//   npm run account -- remove <name> --yes      deletes the account and its hub for good
//   npm run account -- import [folder]          brings accounts, hubs and audio over from
//                                               the old file storage (default ./data)
//
// Add --remote to any of them for the live database, e.g. `npm run account -- list --remote`.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hashPassword, randomHex } from '../src/lib/server/passwords.js';

const WRANGLER = path.join(path.dirname(createRequire(import.meta.url).resolve('wrangler/package.json')), 'bin', 'wrangler.js');
const argv = process.argv.slice(2);
const remote = argv.includes('--remote');
const yes = argv.includes('--yes');
const all = argv.includes('--all');
const [cmd, ...args] = argv.filter((a) => !a.startsWith('--'));
const where = remote ? 'the LIVE database' : 'the local database';

const fail = (msg) => {
	console.error(msg);
	process.exit(1);
};

/** Runs SQL through Wrangler. Values are validated before they get here, so plain quoting is enough. */
function d1(sql) {
	const file = path.join(os.tmpdir(), `hub-${randomHex(6)}.sql`);
	fs.writeFileSync(file, sql);
	try {
		// Reads go as --command: the live database doesn't return rows for --file.
		const source = /^SELECT\b/i.test(sql) && !sql.includes('\n') ? ['--command', sql] : ['--file', file];
		const out = execFileSync(process.execPath, [WRANGLER, 'd1', 'execute', 'DB', remote ? '--remote' : '--local', '--json', ...source], {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'pipe'],
			maxBuffer: 64 * 1024 * 1024
		});
		const parsed = JSON.parse(out.slice(out.indexOf('[')));
		return parsed.flatMap((r) => r.results ?? []);
	} catch (e) {
		fail(String(e.stderr || e.stdout || e.message).trim());
	} finally {
		fs.rmSync(file, { force: true });
	}
}
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const normal = (n) => String(n ?? '').trim().toLowerCase();
function checkName(n) {
	if (!/^[a-z0-9]{1,40}$/.test(n)) fail('Names are 1–40 English letters or numbers');
	if (n === 'guest') fail('"guest" is reserved');
}
const newCode = () => randomHex(4);
function idOf(name) {
	const row = d1(`SELECT id FROM accounts WHERE name = ${q(normal(name))};`)[0];
	if (!row) fail(`No account named "${name}" in ${where}`);
	return row.id;
}

switch (cmd) {
	case 'list': {
		const rows = d1('SELECT a.name, a.id, a.created_at, h.rev FROM accounts a LEFT JOIN hubs h ON h.account = a.id ORDER BY a.created_at;');
		if (!rows.length) console.log(`No accounts in ${where} yet.`);
		for (const r of rows) console.log(`${r.name.padEnd(20)} ${r.id}  since ${new Date(r.created_at).toISOString().slice(0, 10)}  ${r.rev ? `${r.rev} saves` : 'empty hub'}`);
		break;
	}
	case 'add': {
		const name = normal(args[0]);
		const code = args[1] ?? newCode();
		checkName(name);
		if (code.length < 4) fail('Use at least 4 characters');
		if (d1(`SELECT 1 AS x FROM accounts WHERE name = ${q(name)};`).length) fail('That name is taken');
		d1(`INSERT INTO accounts (id, name, hash, created_at) VALUES (${q(randomHex(6))}, ${q(name)}, ${q(await hashPassword(code))}, ${Date.now()});`);
		console.log(`Added "${name}" to ${where}, access code: ${code}`);
		break;
	}
	case 'code': {
		const id = idOf(args[0]);
		const code = args[1] ?? newCode();
		if (code.length < 4) fail('Use at least 4 characters');
		d1(`UPDATE accounts SET hash = ${q(await hashPassword(code))} WHERE id = ${q(id)}; DELETE FROM sessions WHERE account = ${q(id)};`);
		console.log(`New access code for "${normal(args[0])}": ${code} (signed out everywhere)`);
		break;
	}
	case 'rename': {
		const id = idOf(args[0]);
		const next = normal(args[1]);
		checkName(next);
		if (d1(`SELECT 1 AS x FROM accounts WHERE name = ${q(next)} AND id != ${q(id)};`).length) fail('That name is taken');
		d1(`UPDATE accounts SET name = ${q(next)} WHERE id = ${q(id)};`);
		console.log(`"${normal(args[0])}" now signs in as "${next}"`);
		break;
	}
	case 'reset': {
		if (all) {
			d1('DELETE FROM hubs;');
			console.log(`Reset every hub in ${where}`);
		} else {
			if (!args.length) fail('Usage: reset <name>... | --all');
			for (const name of args) {
				d1(`DELETE FROM hubs WHERE account = ${q(idOf(name))};`);
				console.log(`Reset "${normal(name)}": their hub starts over on next load`);
			}
		}
		break;
	}
	case 'remove': {
		if (!yes) fail(`This deletes "${args[0]}" and their hub for good. Add --yes to go ahead.`);
		d1(`DELETE FROM accounts WHERE id = ${q(idOf(args[0]))};`); // sessions and hub go with it
		console.log(`Removed "${normal(args[0])}" from ${where}`);
		break;
	}
	case 'import': {
		const dir = path.resolve(args[0] ?? 'data');
		const auth = JSON.parse(fs.readFileSync(path.join(dir, 'auth.json'), 'utf8'));
		const sql = [];
		let accounts = 0;
		let hubs = 0;
		for (const [id, a] of Object.entries(auth.accounts ?? {})) {
			if (a.guest || !a.hash || !/^[a-f0-9]{12}$/.test(id) || !/^[a-z0-9]{1,40}$/.test(a.name)) continue;
			// Old codes keep working; they're re-hashed the next time each person signs in.
			sql.push(`INSERT OR REPLACE INTO accounts (id, name, hash, created_at) VALUES (${q(id)}, ${q(a.name)}, ${q(`scrypt$${a.salt}$${a.hash}`)}, ${Number(a.createdAt) || Date.now()});`);
			accounts++;
			const file = path.join(dir, 'users', `${id}.json`);
			if (!fs.existsSync(file)) continue;
			const { rev, ...state } = JSON.parse(fs.readFileSync(file, 'utf8'));
			sql.push(`INSERT OR REPLACE INTO hubs (account, data, rev, updated_at) VALUES (${q(id)}, ${q(JSON.stringify(state))}, ${Number(rev) || 1}, ${Date.now()});`);
			hubs++;
		}
		let audio = 0;
		const speech = path.join(dir, 'speech');
		for (const f of fs.existsSync(speech) ? fs.readdirSync(speech) : []) {
			const m = f.match(/^([a-f0-9]{40})\.mp3$/);
			if (!m) continue;
			sql.push(`INSERT OR REPLACE INTO speech (key, audio) VALUES (${q(m[1])}, X'${fs.readFileSync(path.join(speech, f)).toString('hex')}');`);
			audio++;
		}
		if (!sql.length) fail(`Nothing to import in ${dir}`);
		d1(sql.join('\n'));
		console.log(`Imported into ${where}: ${accounts} accounts, ${hubs} hubs, ${audio} audio clips. Everyone keeps their access code.`);
		break;
	}
	default:
		fail('Commands: list, add, code, rename, reset, remove, import. Add --remote for the live site. See scripts/account.mjs.');
}
