// The D1 database (binding DB in wrangler.jsonc).
import { env } from 'cloudflare:workers';

/** @returns {D1Database} */
export const db = () => /** @type {any} */ (env).DB;

export const get_one = (sql, ...args) => db().prepare(sql).bind(...args).first();
export const run = (sql, ...args) => db().prepare(sql).bind(...args).run();
export const statement = (sql, ...args) => db().prepare(sql).bind(...args);
export const batch = (statements) => db().batch(statements);
