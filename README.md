# Prabha Landmarks — Real Estate Platform

A complete rebuild of prabhalandmarks.com: a premium, mobile-first website for **Prabha Sales** and **Prabha Rentals**, with a Super Admin console for listings, enquiries and customers.

| Layer    | Stack |
|----------|-------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, React Hook Form + Zod, Lucide icons |
| Backend  | Java 21 (records, virtual threads), Spring Boot 4, Spring Security (JWT), Spring Data JPA / Hibernate 7, Flyway |
| Database | PostgreSQL 17 |

---

## 1. What's included

**Public website**
- Home page: hero search with a Buy/Rent toggle, both divisions, featured sale and rental listings, categories, popular locations, why-us, how-it-works and testimonials.
- `/sales` and `/rentals` are completely separate listing pages. Filters (category, type, budget, BHK, furnishing, construction status, approvals, locality) live in the URL, so every search can be shared. Sorting and pagination are included.
- Property detail page:
  - photo gallery with a full-screen viewer
  - key facts, specifications, amenities, approvals and documents
  - map, similar properties, share, save, WhatsApp
  - a sticky "I'm interested" bar on mobile
- **Login with mobile number + OTP.** First-time users also give their name and email (email is mandatory).
- "I'm interested" needs sign-in. Each enquiry is stored, duplicates are detected, and the Super Admin gets a branded email. Customers can optionally get a confirmation email.
- My Account: saved properties, my enquiries (with status) and profile.
- About, Contact (enquiry form, plus "list your property" for owners), privacy and terms pages, and a 404 page.

**Super Admin console (`/admin`)**
- Dashboard: counts for each division and category, listing health, a 14-day enquiry trend, and recent listings, enquiries and activity.
- **List Property wizard:** Division → Category → Type → Details → Photos → Location & approvals → Review, then Draft or Publish.
  - The fields shown depend on the property type and division (rooms, land, office, rent or sale).
  - Photos: drag-and-drop upload, automatic resizing and compression in the browser, reordering and cover selection.
  - **Publishing needs at least 5 photos**, a price, an area, a locality and a 30+ character description. This is enforced on both the client and the server.
- Sales Management and Rental Management:
  - search, filters, publish/unpublish, featured, availability (sold / rented / under offer), edit, delete
  - property IDs are generated automatically: `PLS1001…` for sales, `PLR1001…` for rentals
- Enquiries:
  - status workflow: New → Contacted → Site visit → Closed
  - internal notes, call/WhatsApp/email shortcuts
  - email delivery status, with a **Resend** button
- Customers: search, enquiry counts, and block/unblock.
- Categories: add or rename property types for each division and category, and turn them on or off.
- Settings: where enquiry alerts go, the public phone/WhatsApp/email/address/hours, and customer confirmation emails.
- Activity log: every admin sign-in (including failed attempts), listing change, enquiry update and settings change, with the IP address.

**Security**
- Role-based access: `USER`, `SUPER_ADMIN`. Admin tokens last 12 hours; customer tokens last 7 days.
- OTPs are stored only as a SHA-256 hash, expire after 5 minutes and allow at most 5 attempts. There is a 30-second resend cooldown.
- Rate limits apply to OTP requests, admin login and the contact form.
- BCrypt admin password. Bean Validation on every request.
- Uploads are checked by their file signature (JPG/PNG/WebP only), limited to 10 MB, and stored under random names.
- Owner details are never shown publicly; only the locality and city are shown.

---

### Added in the review round

- **Customer sign-in:** mobile number is mandatory and validated (10-digit Indian mobile, starting 6-9). With *Admin → Settings → Customer sign-in* off (default), customers sign in with mobile + email, and new customers also give their name. Turn it on to require an SMS OTP, but only after MSG91 is configured.
- **Extra fields per property type:** in *Admin → Categories*, edit a type and use *Extra fields* to add Yes/No, choose-from-list, number or short-text fields (e.g. Pets allowed, Water supply, Notice period). Mark one "Required to publish" if every listing must have it, or copy a whole set from another type. The listing form asks for them under *More details*, and the property page shows them in the details table. Tick *Show as search filter* on a Yes/No or list field to offer it under *More filters* on Explore Sales/Rentals (Yes/No → on/off chip, list → dropdown); filtered searches stay in the page link (`?cf=pets_allowed:true`), so they can be shared. Rental flats, apartments, villas and houses come with 6 starter fields.
- **Admin → Settings:** RERA number (footer), Instagram/Facebook/YouTube links (footer), announcement bar (top of every page), and **Change password**.
- **Share links:** the detail page shares `/share/p/{code}`, which shows the photo, title and price in WhatsApp/Facebook previews and then opens the property.
- **SEO:** page titles and descriptions on every page, `/sitemap.xml` (published listings) and `/robots.txt`. Set `FRONTEND_URL` to the real domain.
- **Photos:** uploads are stored as JPEG; listing cards automatically get lighter 480px/1000px versions. Files of deleted photos are removed, and a nightly 3:30 AM job clears unused uploads older than 48 hours.
- **Safety net:** a friendly error page instead of a blank screen; after a new deploy, open tabs reload themselves once.
- **Automated tests:** `cd backend && ./mvnw test` (needs Docker; uses a throwaway PostgreSQL). Covers sign-in, admin security, password change, the 5-photo publish rule, Sales/Rentals separation, enquiries, share/sitemap/robots and photo resizing.

## 2. Run locally (development)

Prerequisites: **JDK 21**, **Node 20+**, **Docker** (for PostgreSQL).

```powershell
# 1) PostgreSQL on port 5433
docker run -d --name prabha-postgres -p 5433:5432 -e POSTGRES_DB=prabha -e POSTGRES_USER=prabha -e POSTGRES_PASSWORD=prabha_dev -v prabha_pgdata:/var/lib/postgresql/data postgres:17-alpine

# 2) Backend on http://localhost:8085  (Flyway creates the schema; demo listings are seeded)
cd backend
./mvnw spring-boot:run

# 3) Frontend on http://localhost:5173  (proxies /api and /uploads to :8085)
cd frontend
npm install
npm run dev
```

- Website: http://localhost:5173
- Admin: http://localhost:5173/admin. Sign in with the Super Admin account in `ADMIN_EMAIL` / `ADMIN_PASSWORD`; the development defaults are in `backend/src/main/resources/application.yml`.
- **OTP in development:** no SMS is sent. The code is printed in the backend log and shown in the login dialog ("Development mode: your OTP is …").

---

## 3. Configuration

All settings are environment variables. See [`.env.example`](.env.example).

| Variable | Purpose |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | PostgreSQL connection |
| `JWT_SECRET` | **Required in production.** 32+ random characters (`openssl rand -base64 48`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Super Admin account, created on the **first** start only |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `MAIL_FROM` | Email notifications |
| `OTP_PROVIDER` (`console` / `msg91`), `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID` | SMS delivery of OTPs |
| `OTP_DEV_MODE` | `true` returns the OTP in the API response (forced off in production) |
| `FRONTEND_URL`, `CORS_ORIGINS` | Public site URL(s) |
| `STORAGE_DIR` | Where uploaded photos are kept (`./uploads` by default) |
| `SEED_DEMO_DATA` | Seeds 19 showcase Hyderabad listings into an empty database |

### Email notifications (Gmail)
1. Turn on 2-Step Verification for the Google account.
2. Create an **App Password** (Google Account → Security → App passwords).
3. Set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USERNAME=<the gmail address>`, `SMTP_PASSWORD=<the 16-char app password>`, and `MAIL_FROM=<the same gmail address>`.
4. Restart the backend. The dashboard banner disappears, and new enquiries show **Email sent**.

Until SMTP is configured, enquiries are still saved and listed in the admin, marked **Email skipped**. You can **Resend** them once email works.

### SMS OTP (MSG91)
Create a Flow/OTP template in MSG91 with a `##OTP##` variable. Then set `OTP_PROVIDER=msg91`, `MSG91_AUTH_KEY` and `MSG91_TEMPLATE_ID`. Without these, customers cannot receive OTPs in production.

---

## 4. Production deployment (Docker Compose)

```powershell
copy .env.example .env      # then fill in every secret
docker compose up -d --build
```

This starts PostgreSQL, the API (`prod` profile, non-root user, photos on a persistent volume) and nginx serving the React build, which proxies `/api` and `/uploads`.

**On a real server use the production add-on**, which adds free automatic HTTPS (Caddy + Let's Encrypt), nightly database and photo backups, memory limits for a 2 GB server and database tuning:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

Step-by-step server setup, DNS, updates and restore: **[DEPLOY.md](DEPLOY.md)**.

**Before going live**
- [ ] Set a strong `JWT_SECRET` and `ADMIN_PASSWORD`. The `prod` profile refuses to start without them.
- [ ] Configure SMTP and MSG91.
- [ ] In **Admin → Settings**, replace the placeholder phone `+91 98765 43210` and WhatsApp `919876543210` with real numbers, and check the address.
- [ ] Set `SEED_DEMO_DATA=false` (the default in production) and add the real listings through the wizard.
- [ ] Replace the sample testimonials in `frontend/src/pages/Home.tsx` with real customer reviews.
- [ ] Copy the files in `backups/` off the server regularly (they are created daily by the production add-on).

---

## 5. Project layout

```
backend/   Spring Boot API
  src/main/java/com/prabha/landmarks/
    auth/          OTP, JWT, admin login, SMS senders
    property/      listings, taxonomy, search (JPA Specifications), admin + public APIs
    enquiry/       interests, saved properties, contact form, /api/me
    notification/  email after commit (async, on virtual threads), delivery log
    admin/         dashboard, users, settings, audit APIs
    storage/       image uploads
    audit/ settings/ user/ common/ config/ seed/
  src/main/resources/db/migration/   Flyway SQL
frontend/  React app
  src/pages/       public pages
  src/admin/       Super Admin console
  src/components/  header, footer, cards, gallery, auth dialog, UI kit
  src/lib/         API client, auth, queries, formatting
```

### API overview
| Area | Endpoints |
|---|---|
| Public | `GET /api/public/properties`, `/properties/{code}`, `/properties/{code}/similar`, `/meta`, `/locations/suggest`, `POST /api/public/contact` |
| Auth | `POST /api/auth/otp/request`, `/otp/verify`, `/admin/login` |
| Customer | `GET/PUT /api/me`, `GET/POST /api/me/enquiries`, `GET /api/me/saved`, `PUT/DELETE /api/me/saved/{id}` |
| Admin | `/api/admin/dashboard`, `/properties` (CRUD + `status`/`featured`/`availability`), `/uploads`, `/property-types`, `/enquiries`, `/users`, `/settings`, `/audit-logs` |

---

## 6. Android app (next phase)

The site is responsive, touch-first and comes with a web manifest, so it can ship to the Play Store with the same code:
- **Capacitor** wraps the built React app as a native Android project (`npx cap add android`) and gives access to native features like push notifications and contacts. This is the recommended route.
- Alternatively, a **Trusted Web Activity** (Bubblewrap) publishes the live website as an app.

The REST API is already stateless and token-based, so a native app can use the same endpoints.
