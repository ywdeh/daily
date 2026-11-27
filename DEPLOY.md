# Putting the hub online

The hub is one small Node server that keeps everything in files (`/data`). The setup
here runs it in Docker behind [Caddy](https://caddyserver.com), which gets and renews
the HTTPS certificate by itself.

**What it needs:** a small Linux server (VPS) with a disk that persists, Docker, and a
domain you control. It can't run on serverless hosts (Vercel, Netlify, Cloudflare
Workers): those have no lasting disk. Run **one** copy only, since the files and the
sign-in lockout live in that one process.

## 1. Point the domain at the server

At your DNS provider, add an `A` record (and `AAAA` if the server has IPv6):

| Type | Name | Value |
| ---- | ---- | ----- |
| A    | daily | your server's IP |

Ports 80 and 443 must be open on the server, since Caddy uses them to get the certificate.

## 2. Start it

Copy the project to the server (without `node_modules`, `build` and `data`), then:

```sh
echo "HUB_DOMAIN=daily.hedwy.art" > .env
docker compose up -d --build
```

Open `https://daily.hedwy.art`. The first start can take a minute while the certificate is issued.

## 3. Accounts

Either bring the accounts you already have:

```sh
docker compose cp ./data/. hub:/data/
docker compose exec -u root hub chown -R node:node /data
docker compose restart hub
```

or start empty and add people:

```sh
docker compose exec hub node scripts/account.mjs add hedwy
docker compose exec hub node scripts/account.mjs add kirill
```

Each prints a first access code; it can be changed in Settings. The same script also does
`list`, `code <name>` (new code, signs them out everywhere), `rename`, `reset <name>`
(wipes their hub, keeps the account) and `remove <name> --yes`. It's safe to run while the
hub is up. Locally it's `npm run account -- <command>`.

Guests need nothing: their hub stays in their own browser and nothing of it reaches the server.

## 4. Backups

Everything is in the `hub-data` volume. To copy it out:

```sh
docker compose cp hub:/data ./backup-$(date +%F)
```

Run that from a daily cron job and keep the copies somewhere off the server.

## 5. Updates

```sh
docker compose up -d --build
```

Data stays in the volume across rebuilds.

## Settings the container uses

| Variable | Set to | Why |
| -------- | ------ | --- |
| `ORIGIN` | `https://<domain>` | Form posts are checked against it (cross-site protection) |
| `ADDRESS_HEADER`, `XFF_DEPTH` | `X-Forwarded-For`, `1` | The visitor's real address behind Caddy, so a lockout after wrong codes only hits that visitor |
| `BODY_SIZE_LIMIT` | `5M` | Room for a hub with lots of notes (the default is 512 KB) |
| `DATA_DIR` | `/data` | Where accounts and hubs are kept |

Without Docker it's the same app: `npm ci && npm run build`, then run `node build` with
those variables set (plus `PORT`), behind any proxy that does HTTPS.

## Good to know

- Pronunciation in lessons comes from Google Translate's speech service. Each phrase is
  fetched once and kept in `/data/speech`, so it keeps working if the service is down,
  for everything already heard.
- Sign-in cookies only work over HTTPS in production. That's intended.
- The site asks search engines not to index it (`robots.txt` and a header).
