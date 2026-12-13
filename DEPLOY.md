# Going live — Prabha Landmarks

One small cloud server runs everything: database, backend, website, free HTTPS and nightly backups.

## 1. What you need (one-time)

| Item | Suggested (low budget) | Approx. cost |
|---|---|---|
| Server (VPS) | 2 vCPU · 2 GB RAM · 40 GB SSD, Ubuntu 24.04 — e.g. Hostinger KVM 2, DigitalOcean, AWS Lightsail (Mumbai region) | ₹500–1,200 / month |
| Domain | prabhalandmarks.com (already owned) — access to its DNS settings | existing |
| Email sending | Gmail / Google Workspace App Password, or Zoho Mail, or Brevo free plan (300 emails/day) | free |
| SMS OTP (optional, later) | MSG91 account + DLT-approved OTP template | ~₹0.20 per SMS |

A 2 GB server comfortably handles thousands of visitors a day with this setup (search answers in ~20 ms from cache).

### Photo storage

Each listing has 6–10 HD photos. The admin's browser resizes them to 2000 px on the long side before upload, and the server adds two light versions for cards and previews: about **0.7–1 MB per photo, up to ~10 MB per listing**.

| Listings | Photos on disk | With the backup mirror |
|---|---|---|
| 500 | ~5 GB | ~10 GB |
| 2,000 | ~20 GB | ~40 GB |
| 4,000 | ~40 GB | ~80 GB |

Hostinger KVM 2 includes about 100 GB of NVMe disk (check the current plan), so it holds roughly 4,000 listings with backups before an upgrade is needed. Check usage any time with `df -h` and `du -sh /var/lib/docker/volumes/*uploads*`.

## 2. Point the domain at the server

In the domain's DNS settings add:

| Type | Name | Value |
|---|---|---|
| A | `@` | server's public IP |
| A | `www` | server's public IP |

Wait until `ping prabhalandmarks.com` shows the server IP (usually minutes, up to a few hours).

## 3. Prepare the server (once)

```bash
# as root on the new Ubuntu server
curl -fsSL https://get.docker.com | sh
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
mkdir -p /opt/prabha && cd /opt/prabha
# copy the project here (git clone, or scp/rsync from your PC)
```

## 4. Fill in `.env`

```bash
cp .env.example .env
nano .env
```

Required:

- `DOMAIN=prabhalandmarks.com`
- `FRONTEND_URL=https://prabhalandmarks.com`
- `CORS_ORIGINS=https://prabhalandmarks.com,https://www.prabhalandmarks.com`
- `DB_PASSWORD=` long random text — `openssl rand -base64 24`
- `JWT_SECRET=` long random text — `openssl rand -base64 48`
- `ADMIN_EMAIL=` and `ADMIN_PASSWORD=` (10+ characters, letters and numbers) — the Super Admin login
- `SMTP_HOST / SMTP_USERNAME / SMTP_PASSWORD / MAIL_FROM` — so enquiry emails reach the admin
- `WEB_BIND=127.0.0.1`
- `SEED_DEMO_DATA=false` (true only for a demo site)

## 5. Start

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps      # all "running"/"healthy"
```

Open `https://prabhalandmarks.com` — Caddy fetches the HTTPS certificate automatically on the first visit (takes a few seconds).

Then sign in at `https://prabhalandmarks.com/admin` and, in **Settings**, fill in the real phone, WhatsApp, address, office hours, RERA number and social links.

## 6. Updating to a new version

```bash
cd /opt/prabha
git pull            # or copy the new files over
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

Database changes are applied automatically on start (Flyway). Listings, photos and users are kept.

## 7. Backups

- Once a day (first run 10 minutes after start) a database dump is written to `/opt/prabha/backups` and kept for 14 days (`BACKUP_KEEP_DAYS`).
- Photos are mirrored into `/opt/prabha/backups/photos`: only new photos are copied, so the backup grows only as listings are added.
- **Copy them off the server** regularly (e.g. weekly download, or the hosting provider's snapshot feature) — a backup on the same machine does not protect against losing the machine.

Restore a database dump:

```bash
docker compose exec -T db pg_restore -U prabha -d prabha --clean --if-exists < backups/db_YYYY-MM-DD_HHMM.dump
```

Restore photos (e.g. on a new server):

```bash
docker compose cp backups/photos/. backend:/app/uploads/
```

## 8. Useful commands

```bash
docker compose logs -f backend          # live backend log
docker compose restart backend          # restart the API
docker stats                            # memory / CPU per service
```

## 9. After go-live checklist

- [ ] Home, Explore Sales, Explore Rentals, a property page load over **https**
- [ ] Register as a customer, press **I'm interested** → the admin receives the email
- [ ] Contact form → the admin receives the email
- [ ] Admin: add a property with 6–10 photos and publish → visible on the site immediately
- [ ] Share a property on WhatsApp → preview shows photo, title and price
- [ ] `https://prabhalandmarks.com/sitemap.xml` lists the properties → submit it in Google Search Console
- [ ] `backups/` has today's files
