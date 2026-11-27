// Manage accounts from the command line. Safe to run while the server is up:
// it uses the server's own storage module, and the server picks the changes up.
//
//   npm run account -- list
//   npm run account -- add <name> [code]        code is generated when left out
//   npm run account -- code <name> [code]       new access code, signs them out everywhere
//   npm run account -- rename <name> <new name>
//   npm run account -- reset <name>... | --all  wipes their hub (account and code stay)
//   npm run account -- remove <name> --yes      deletes the account and its hub for good
//
// Set DATA_DIR to point at another data folder (default ./data).
import crypto from 'node:crypto';

process.env.HUB_QUIET = '1';
const store = await import('../src/lib/server/store.js');

const [cmd, ...args] = process.argv.slice(2);
const code = () => crypto.randomBytes(6).toString('base64url');
const fail = (msg) => {
	console.error(msg);
	process.exit(1);
};
const idOf = (name) => {
	const id = store.findAccount(name);
	if (!id || store.isGuest(id)) fail(`No account named "${name}"`);
	return id;
};

switch (cmd) {
	case 'list': {
		const all = store.listAccounts();
		if (!all.length) console.log('No accounts yet.');
		for (const a of all) console.log(`${a.name.padEnd(20)} ${a.id}  since ${new Date(a.createdAt).toISOString().slice(0, 10)}`);
		break;
	}
	case 'add': {
		const [name, pw = code()] = args;
		if (!name) fail('Usage: add <name> [code]');
		try {
			store.createAccount(name, pw);
		} catch (e) {
			fail(e.message);
		}
		console.log(`Added "${store.normalizeName(name)}", access code: ${pw}`);
		break;
	}
	case 'code': {
		const [name, pw = code()] = args;
		const id = idOf(name);
		const err = store.passwordProblem(pw);
		if (err) fail(err);
		store.setPassword(id, pw);
		console.log(`New access code for "${store.accountName(id)}": ${pw} (signed out everywhere)`);
		break;
	}
	case 'rename': {
		const [name, next] = args;
		if (!next) fail('Usage: rename <name> <new name>');
		const err = store.renameAccount(idOf(name), next);
		if (err) fail(err);
		console.log(`"${name}" now signs in as "${store.normalizeName(next)}"`);
		break;
	}
	case 'reset': {
		const ids = args.includes('--all') ? store.listAccounts().map((a) => a.id) : args.map(idOf);
		if (!ids.length) fail('Usage: reset <name>... | --all');
		for (const id of ids) {
			await store.clearState(id);
			console.log(`Reset "${store.accountName(id)}": their hub starts over on next load`);
		}
		break;
	}
	case 'remove': {
		const [name] = args;
		if (!args.includes('--yes')) fail(`This deletes "${name}" and their hub for good. Add --yes to go ahead.`);
		const id = idOf(name);
		await store.deleteAccount(id);
		console.log(`Removed "${name}"`);
		break;
	}
	default:
		fail('Commands: list, add, code, rename, reset, remove. See scripts/account.mjs for details.');
}
