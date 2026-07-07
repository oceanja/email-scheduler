<div align="center">

# 📧 MailFlow — Email Scheduler Service

**Reliable, at-scale email scheduling** — schedule bulk emails for any future time, with persistence across restarts, hourly rate limiting, and a modern dashboard.

Built for the **ReachInbox** assignment using **BullMQ + Redis**, **PostgreSQL**, and **Next.js**.

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![BullMQ](https://img.shields.io/badge/BullMQ-Redis-DC382D?logo=redis&logoColor=white)](https://docs.bullmq.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)

🎥 **[Demo Video](https://drive.google.com/file/d/1QNCz-CVG1FROyhVzDP6NXfcW9-JKOPN9/view?usp=sharing)**

</div>

---

## ✨ Highlights

- 🕒 **Schedule for the future** — pick a start time, or send immediately
- 🔁 **Survives restarts** — jobs persisted in Redis + Postgres; no duplicates, no reset
- 🚦 **Hourly rate limiting** — Redis-backed counters; over-limit emails are **rescheduled, never dropped**
- ⚡ **Concurrent workers** — process multiple emails in parallel, safely
- 📊 **Live dashboard** — status badges, progress bars, stats, search, auto-refresh
- 📥 **Bulk recipients** — add manually or upload **CSV / TXT** with validation & de-duplication
- 🔐 **Google OAuth** — sign in with Google (NextAuth)

---

## 🧱 Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | TypeScript · Express · BullMQ · Prisma |
| **Datastores** | PostgreSQL (persistence) · Redis (queue + rate limits) |
| **Mail** | Nodemailer · Ethereal (test SMTP) |
| **Frontend** | Next.js (App Router) · React · Tailwind CSS · NextAuth |
| **Tooling** | tsx · Prisma Migrate |

---

## 🏗 Architecture

```
                        ┌──────────────────────────┐
                        │   Next.js Frontend (3000) │
                        │  Login · Compose · Dash   │
                        └────────────┬─────────────┘
                                     │  REST (fetch)
                                     ▼
                        ┌──────────────────────────┐
                        │   Express API (4000)      │
                        │  validate → persist → enqueue
                        └───────┬───────────┬──────┘
                                │           │
                   ┌────────────▼──┐   ┌────▼──────────────┐
                   │  PostgreSQL   │   │  Redis (BullMQ)   │
                   │  Jobs +       │   │  delayed jobs +   │
                   │  Recipients   │   │  rate counters    │
                   └────────────▲──┘   └────┬──────────────┘
                                │           │  picks up due jobs
                                │      ┌────▼──────────────┐
                                └──────┤  BullMQ Worker    │──► ✉️ SMTP (Ethereal)
                                update │  send · throttle  │
                                status │  rate-limit       │
                                       └───────────────────┘
```

**Flow:** the API validates a request, stores the campaign + recipients in Postgres, and enqueues **one delayed BullMQ job**. When the delay elapses, the **worker** loads pending recipients, enforces the hourly limit, sends via SMTP, and updates each recipient's status. The dashboard reads state back and refreshes live.

> **No cron jobs** are used — scheduling is handled entirely by BullMQ's delayed jobs.

---

## 📂 Project Structure

```
email-scheduler/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # User · EmailJob · EmailRecipient
│   │   └── migrations/
│   └── src/
│       ├── env.ts                 # loads .env, typed config
│       ├── index.ts               # server entrypoint
│       ├── app.ts                 # express app + CORS
│       ├── db/prisma.ts           # Prisma client
│       ├── modules/email/         # controller · routes · service
│       ├── queue/
│       │   ├── email.queue.ts     # BullMQ queue
│       │   └── email.worker.ts    # sender + rate limiter
│       └── utils/mailer.ts        # nodemailer transporter
│
└── frontend/
    ├── app/
    │   ├── login/  dashboard/  sent/  compose/  email/[id]/
    │   └── api/auth/[...nextauth]/    # NextAuth (Google)
    ├── components/                # AppShell · Sidebar · StatusBadge
    └── lib/api.ts                 # typed API client
```

---

## ⚙️ Environment Variables

### Backend — `backend/.env`
```env
DATABASE_URL=postgresql://user:password@localhost:5432/reachinbox_db

# Redis (optional — defaults to 127.0.0.1:6379)
REDIS_HOST=localhost
REDIS_PORT=6379

# SMTP (Ethereal for testing — https://ethereal.email)
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=<ethereal_email>
SMTP_PASS=<ethereal_password>
SMTP_FROM=ReachInbox <no-reply@reachinbox.dev>   # optional

# Throughput
MAX_EMAILS_PER_HOUR=200
WORKER_CONCURRENCY=5

# CORS — comma-separated allowed frontend origins (optional)
FRONTEND_URL=http://localhost:3000
```
> The backend auto-loads `backend/.env` via Node's built-in loader — no extra setup.

### Frontend — `frontend/.env.local`
```env
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<random_secret>

GOOGLE_CLIENT_ID=<google_client_id>
GOOGLE_CLIENT_SECRET=<google_client_secret>

# Backend API base (optional — defaults to http://localhost:4000)
NEXT_PUBLIC_API_URL=http://localhost:4000
```

---

## 🚀 Getting Started (Local)

### Prerequisites
- **Node.js 20.12+** (Node 25 recommended)
- **PostgreSQL** and **Redis** running locally
- Ethereal SMTP credentials · Google OAuth credentials

### 1. Backend API
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev      # creates tables
npm run dev                 # → http://localhost:4000
```

### 2. Worker (separate terminal — this sends the emails)
```bash
cd backend
npm run worker              # → "Email worker started"
```

### 3. Frontend (separate terminal)
```bash
cd frontend
npm install
npm run dev                 # → http://localhost:3000
```

Open 👉 **http://localhost:3000**

### 📬 Viewing sent emails
SMTP uses **Ethereal** (a fake inbox), so nothing reaches a real mailbox. The **worker terminal** prints a preview link for every send:
```
📨 Sent to alice@example.com — preview: https://ethereal.email/message/xxxx
```
Open that link to view the rendered email.

---

## 🖥 Features

### Scheduled Campaigns — `/dashboard`
- Live stat cards: **campaigns · recipients · sent · pending**
- Per-campaign **status badge** (Scheduled / Sending / Sent) + **send-progress bar**
- **Search** by subject, body, or recipient
- **Auto-refresh** every 8s as the worker delivers
- **Delete / cancel** a campaign with one click

### Campaign Detail — `/email/[id]`
- Full message + scheduling config (start time, delay, hourly limit)
- **Per-recipient status table** with sent/scheduled timestamps

### Sent — `/sent`
- Delivered emails only, newest first, with search

### Compose — `/compose`
- Add recipients (Enter / comma) or **upload CSV / TXT**
- Email validation + de-duplication
- **Inline validation** & success/error banners
- **Start time** (empty = send now) · **delay between emails** · **hourly limit**

---

## 🔌 API Reference

Base URL: `http://localhost:4000`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/email/schedule` | Schedule a new campaign |
| `GET` | `/api/email/scheduled` | List all campaigns (with derived status) |
| `GET` | `/api/email/sent` | List delivered emails (newest first) |
| `GET` | `/api/email/:id` | Fetch one campaign + recipients |
| `DELETE` | `/api/email/:id` | Cancel / delete a campaign |
| `GET` | `/api/email/test-db` | Database health check |

<details>
<summary><b>Example — schedule a campaign</b></summary>

```bash
curl -X POST http://localhost:4000/api/email/schedule \
  -H "Content-Type: application/json" \
  -d '{
    "subject": "Hello from MailFlow",
    "body": "This is a scheduled email.",
    "emails": ["alice@example.com", "bob@example.com"],
    "startTime": "2026-07-07T18:00:00.000Z",
    "delayBetweenEmails": 5,
    "hourlyLimit": 100,
    "userEmail": "me@example.com",
    "userName": "Me"
  }'
```
</details>

---

## 🧠 How It Works

### Scheduling
Campaigns are stored in Postgres and enqueued as **BullMQ delayed jobs** (delay = `startTime − now`). No polling, no cron.

### Persistence on restart
BullMQ persists jobs in Redis; Postgres holds job metadata and per-recipient state. On restart, future jobs continue, in-flight recipients resume from `pending`, and **no email is sent twice** (the worker re-queries `pending` recipients each run).

### Rate limiting
A Redis counter keyed per **user + hour** enforces `min(job.hourlyLimit, MAX_EMAILS_PER_HOUR)`. When the limit is hit, the worker **gives back the slot and re-enqueues the remaining recipients for the next hour** — nothing is dropped, order is preserved.

### Concurrency & throttling
`WORKER_CONCURRENCY` controls parallel job processing; `delayBetweenEmails` throttles sends within a batch.

---

## ☁️ Deployment

Deploy as **four pieces**: managed Postgres, managed Redis, the backend (API **+** worker), and the frontend.

**1. Provision datastores**
- **Postgres** — [Neon](https://neon.tech), [Supabase](https://supabase.com), or Railway → copy the connection string into `DATABASE_URL`.
- **Redis** — [Upstash](https://upstash.com) or Railway → set `REDIS_HOST` / `REDIS_PORT` (and password if required).

**2. Run migrations** against the production DB:
```bash
cd backend && npx prisma migrate deploy
```

**3. Deploy the backend** (Railway / Render / Fly.io) as **two services from the same repo**, sharing the same env vars:
| Service | Start command |
|---|---|
| **API** | `npm run start` |
| **Worker** | `npm run start:worker` |

Set `FRONTEND_URL` to your deployed frontend origin (for CORS).

**4. Deploy the frontend** to **Vercel** (recommended for Next.js):
- Root directory: `frontend`
- Env vars: `NEXTAUTH_URL` (your Vercel URL), `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID/SECRET`, and `NEXT_PUBLIC_API_URL` (your deployed API URL).
- Add the Vercel URL to the Google OAuth **Authorized redirect URIs** (`<url>/api/auth/callback/google`).

> **Checklist:** ✅ `migrate deploy` run · ✅ API + Worker both running · ✅ `FRONTEND_URL` matches the frontend · ✅ `NEXT_PUBLIC_API_URL` matches the API · ✅ Google redirect URI added.

---

## ⚠️ Assumptions & Trade-offs

- The hourly limit is **per-user, per-hour** (global counter), not per-sender — a deliberate simplification.
- Over-limit recipients are **rescheduled to the next hour**, not dropped.
- The logged-in user is passed from the frontend; the backend **upserts the user by email** on first schedule (no seeding, no hardcoded IDs). Unauthenticated requests fall back to a `dev@local` user.
- **Ethereal Email** stands in for a production SMTP provider.
- The BullMQ worker runs as a **separate process** (`npm run worker`).

---

<div align="center">
Built with ❤️ using BullMQ · Redis · PostgreSQL · Next.js
</div>
