# EventHub — Event Management & Registration Platform

EventHub lets organizations create event websites, customize landing pages, build registration forms, manage free ticket categories, and export participant lists.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router |
| Backend | Java 21, Spring Boot 3.4, Spring Web, Spring Security, Spring Data MongoDB |
| Authentication | JWT + BCrypt password hashing |
| Database | MongoDB / MongoDB Atlas |
| Email | Spring Boot JavaMailSender (optional SMTP) |
| QR | ZXing |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas |

The frontend remains React + TypeScript. The previous Express/Node.js API has been removed and replaced by the `backend/` Spring Boot Maven application.

## Repository structure

```text
eventhub/
├── src/                         # React + TypeScript frontend
├── public/                      # Public frontend assets (if present)
├── backend/
│   ├── src/main/java/com/eventhub/
│   ├── src/main/resources/application.properties
│   ├── pom.xml
│   └── Dockerfile
├── package.json                 # Frontend dependencies and scripts only
├── .env.example
└── README.md
```

## Features

- Organization signup, login, profile/password management and account deletion.
- Organization data isolation on authenticated API endpoints.
- Event create, edit, delete, publish, unpublish, close, reopen and cancel.
- Landing page section/theme configuration.
- Dynamic registration form fields and server-side validation.
- Free ticket categories and MongoDB atomic seat reservation using conditional updates.
- Public event pages and registration without visitor login.
- Unique registration IDs and QR code data URLs.
- Participant lists, search, pagination and CSV export.
- Admin bootstrap/login, organization activation/deactivation, event moderation and platform totals.
- Optional SMTP registration confirmation email; registration remains saved if SMTP is not configured or delivery fails.
- Image/document upload endpoint stores files under `uploads/`.

## MongoDB collections

1. `organizations` — organization profile, status and BCrypt password hash.
2. `events` — event data, landing page sections, theme and capacity.
3. `registrationForms` — event-specific dynamic fields.
4. `ticketCategories` — free ticket types and registered quantities.
5. `registrations` — attendee details, ticket choice, registration ID and QR data URL.
6. `admins` — platform administrator accounts.

Indexes are created at backend startup for organization/admin email, event slug, event ownership, event form, ticket event, registration ID and registration lookups.

## Local setup

### Requirements

- Node.js 20+ and npm
- Java 21
- Maven 3.9+
- MongoDB local instance or MongoDB Atlas connection string

### 1. Configure environment

Copy `.env.example` to `.env` as a reference. Spring Boot does not automatically read a root `.env` file. Set backend variables in your terminal or IDE Run Configuration.

PowerShell example:

```powershell
$env:MONGODB_URI="mongodb://localhost:27017/eventhub"
$env:JWT_SECRET="replace-this-with-a-random-secret-at-least-32-characters"
$env:FRONTEND_URL="http://localhost:5173"
```

For production, always set a unique strong `JWT_SECRET`. Never commit `.env` or real credentials.

### 2. Start the backend

```powershell
cd backend
mvn spring-boot:run
```

The API runs at `http://localhost:8080`. Health check: `http://localhost:8080/api/health`.

### 3. Start the frontend

Open a second terminal in the repository root:

```powershell
npm install
$env:VITE_API_BASE_URL="http://localhost:8080/api"
npm run dev
```

Vite prints the local frontend URL (normally `http://localhost:5173`).

### 4. Build

Frontend:

```bash
npm run build
```

Backend:

```bash
cd backend
mvn clean package
```

## Environment variables

### Backend

| Variable | Required | Purpose |
|---|---:|---|
| `MONGODB_URI` | Yes | MongoDB connection URI |
| `JWT_SECRET` | Yes in production | At least 32 characters; JWT signing key |
| `JWT_EXPIRATION_MS` | No | JWT lifetime; default 86400000 |
| `PORT` | No | Hosting platform port; default 8080 |
| `FRONTEND_URL` | No | Frontend origin documentation/configuration |
| `CLOUDINARY_CLOUD_NAME` | Yes for uploads | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes for uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes for uploads | Cloudinary API secret; keep private |
| `ADMIN_EMAIL` | No | Optional preset admin email |
| `ADMIN_PASSWORD` | No | Optional preset admin password |
| `SMTP_HOST` | No | SMTP server host |
| `SMTP_PORT` | No | SMTP port; default 587 |
| `SMTP_USERNAME` | No | SMTP account username |
| `SMTP_PASSWORD` | No | SMTP app password/credential |
| `SMTP_FROM` | No | Sender display name/address |

### Frontend

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Full backend API base URL, e.g. `https://your-api.onrender.com/api` |

### SMTP

SMTP is optional. If the SMTP host, username or password is missing, registration succeeds and the backend logs that email delivery was skipped. Configure Gmail SMTP with an App Password (not your normal Gmail password) or another SMTP provider to send real emails.

## Deployment overview

### MongoDB Atlas
1. Create a MongoDB Atlas cluster and database user.
2. Configure Network Access to allow the deployed backend to connect.
3. Copy the MongoDB connection string and set it as `MONGODB_URI` on Render.

### Backend — Render
1. Push this repository to GitHub.
2. Create a Render Web Service from the repository.
3. Set **Root Directory** to `backend`.
4. Choose **Docker** as the runtime.
5. Add `MONGODB_URI` and a strong `JWT_SECRET`; add SMTP/admin variables only if needed.
6. Deploy. Confirm `https://YOUR-API/api/health` returns `status: ok`.

### Frontend — Vercel
1. Import the same GitHub repository into Vercel.
2. Set **Root Directory** to the repository root.
3. Framework preset: Vite.
4. Build command: `npm run build`; output directory: `dist`.
5. Add `VITE_API_BASE_URL=https://YOUR-API.onrender.com/api`.
6. Deploy and test organization signup, event publishing and public registration.

The backend CORS configuration currently permits bearer-token requests from browser origins. For a production launch, restrict allowed origins to the exact Vercel domain.

**Uploads:** Files are stored in Cloudinary. Configure the three `CLOUDINARY_*` environment variables before using image/document uploads; the backend does not fall back to local disk.

## Important implementation notes / limitations

- The API uses MongoDB documents with string IDs to preserve the frontend's existing ID contract.
- Organization and admin APIs check JWT role and ownership in the controller; the Spring Security filter chain is stateless.
- Seat reservations use conditional MongoDB updates and compensating rollback if the selected ticket is full. Run concurrent-registration tests against your target MongoDB deployment before production.
- Some dashboard chart series currently return empty arrays; headline totals and event/participant lists are implemented.
- Cloudinary credentials are required to use image/document uploads. The application does not silently fall back to local disk storage.
- The frontend keeps access tokens in memory; a browser refresh requires signing in again.
- Do not use demo or weak secrets in production.

## Main API routes

- `POST /api/auth/signup`, `POST /api/auth/login`
- `GET/PUT /api/organizations/profile`, `PUT /api/organizations/password`, `DELETE /api/organizations/account`
- `GET /api/dashboard/stats`
- `GET/POST /api/events`, `GET/PUT/DELETE /api/events/{id}`, `GET /api/events/{id}/stats`
- `GET/PUT /api/events/{id}/landing-page`
- `GET/PUT /api/events/{id}/registration-form`
- `GET/POST /api/events/{id}/tickets`, `PUT/DELETE /api/tickets/{ticketId}`
- `GET /api/events/{id}/participants`, `GET /api/participants`, `GET /api/events/{id}/participants/export`
- `GET /api/public/events`, `GET /api/public/events/{slug}`, `POST /api/public/events/{slug}/register`
- `/api/admin/status`, `/api/admin/bootstrap`, `/api/admin/login`, `/api/admin/stats`, `/api/admin/organizations`, `/api/admin/events`



### Cloudinary setup

1. Create a free account at https://cloudinary.com/users/register_free.
2. Open the Cloudinary Console and copy the Cloud Name, API Key and API Secret.
3. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` in your local backend environment or hosting provider's secret environment settings.
4. Never commit the API secret or put it in a `VITE_` frontend variable.
5. Authenticated organization uploads are saved under `eventhub/organizations/<organizationId>`; public registration uploads are saved under `eventhub/public`. The backend stores Cloudinary metadata in the MongoDB `mediaAssets` collection.

The organization-only `DELETE /api/uploads?publicId=<public_id>` endpoint deletes an asset only when its `organizationId` matches the authenticated organization.
