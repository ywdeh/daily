# Putting daily.hedwy.art online

The hub runs on **Cloudflare Workers**, with everything stored in a **D1** database
(accounts, sign-ins, hubs, cached pronunciation). Every push to `main` on GitHub
builds and deploys it on its own.

## Once: set it up

### 1. hedwy.art on Cloudflare

The domain has to be a site in your Cloudflare account. If it isn't yet: Cloudflare
dashboard → **Add a domain** → `hedwy.art`, then at your registrar switch the
nameservers to the two Cloudflare gives you. Wait until Cloudflare shows it as **Active**.
Don't add a DNS record for `daily`: the deploy creates it.

### 2. The database

In a terminal in this folder:

```sh
npx wrangler login
npx wrangler d1 create daily
```

It prints a `database_id`. Put it in `wrangler.jsonc` in place of the zeros, then commit
and push that change.

### 3. Connect the GitHub repo

Cloudflare dashboard → **Workers & Pages** → **Create** → **Import a repository** →
pick `ywdeh/daily`, then:

| Setting | Value |
| ------- | ----- |
| Project name | `daily` (must match `name` in `wrangler.jsonc`) |
| Build command | `npm run build` |
| Deploy command | `npm run deploy` |

`npm run deploy` first brings the database tables up to date (`migrations/`), then
deploys, and attaches `daily.hedwy.art` with its certificate.

### 4. Accounts

To bring over what you have locally (hedwy, kirill, their hubs and the cached audio);
everyone keeps their access code:

```sh
npm run account -- import --remote
```

Or start fresh with `npm run account -- add <name> --remote`; it prints a first code.

## Every day

- **Deploy:** push to `main`. Watch it under the Worker → **Deployments**.
- **Accounts:** `npm run account -- <command> --remote`, where the command is `list`,
  `add <name>`, `code <name>` (new code, signs them out everywhere), `rename <name> <new>`,
  `reset <name>` (wipes their hub, keeps the account) or `remove <name> --yes`.
  Without `--remote` they change the local database that `npm run dev` uses.
- **Backups:** `npx wrangler d1 export daily --remote --output backup.sql`. D1 also keeps
  30 days of history you can restore to: `npx wrangler d1 time-travel restore daily --timestamp <when>`.
- **Database changes:** add a new numbered file in `migrations/`. The next deploy applies it.

## Locally

```sh
npm install
npm run db:migrate        # creates the local database in .wrangler/
npm run account -- import # optional: your old ./data folder
npm run dev
```

`npm run preview` runs the production build on the real Workers runtime.

## Good to know

- **Free plan:** checking an access code takes a few dozen milliseconds of CPU, more
  than the free plan's 10 ms per request. Cloudflare allows occasional bursts, so signing
  in normally works. If sign-ins ever fail with a CPU error, the $5/month Workers Paid
  plan removes the limit.
- **Guests** store nothing on the server: their hub lives in their own browser.
- **Pronunciation** comes from Google Translate's speech service, which isn't an
  official API. Each phrase is fetched once and kept in the database.
- **Search engines** are asked not to index the site (a header and `robots.txt`).
