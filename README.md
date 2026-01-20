# 📧 Email Scheduler Service 

A production-grade **email scheduling system** built as part of the ReachInbox assignment.  
This project demonstrates reliable email scheduling at scale using **BullMQ + Redis**, persistence across restarts, rate limiting, and a modern dashboard UI.

🎥 Demo Video : https://drive.google.com/file/d/1QNCz-CVG1FROyhVzDP6NXfcW9-JKOPN9/view?usp=sharing

---

## 🚀 Tech Stack

### Backend
- **TypeScript**
- **Express.js**
- **BullMQ** (Redis-backed job queue)
- **PostgreSQL** (via Prisma ORM)
- **Redis**
- **Ethereal Email** (fake SMTP for testing)

### Frontend
- **Next.js (App Router)**
- **TypeScript**
- **Tailwind CSS**
- **Google OAuth (NextAuth)**

---

## 📂 Project Structure
```
email-scheduler/
├── backend/
│ ├── src/
│ │ ├── modules/
│ │ │ └── email/
│ │ ├── queue/
│ │ │ └── email.worker.ts
│ │ ├── db/
│ │ └── utils/
│ └── prisma/
│ └── schema.prisma
│
├── frontend/
│ └── app/
│ ├── login/
│ ├── dashboard/
│ ├── sent/
│ ├── compose/
│
└── README.md
```


---

## ⚙️ Environment Variables

### Backend (`backend/.env`)
```env
DATABASE_URL=postgresql://user:password@localhost:5432/email_scheduler
REDIS_HOST=localhost
REDIS_PORT=6379

SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=<ethereal_email>
SMTP_PASS=<ethereal_password>

MAX_EMAILS_PER_HOUR=200
WORKER_CONCURRENCY=5
```
### Frontend (`frontend/.env.local`)
```env
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=supersecretkey

GOOGLE_CLIENT_ID=<google_client_id>
GOOGLE_CLIENT_SECRET=<google_client_secret>
```

## How to Run the Project
### Backend Setup
```
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```
### Start BullMQ Worker
```
cd backend
npx ts-node src/queue/email.worker.ts
```
### Frontend Setup
```cd frontend
npm install
npm run dev
```
Open 👉 http://localhost:3000

### Authentication
Google OAuth implemented using NextAuth

**On successful login**:

- User is redirected to dashboard.
- Name, email & avatar are shown in UI.
- Logout supported.

### 🖥 Dashboard Features

✅ Scheduled Emails:

- View all scheduled email jobs:
- Shows:
   - Recipient
   - Subject
   - Scheduled time
   - Status

✅ Sent Emails:

- Shows only successfully sent emails
- Displays:
  - Recipient
  - Subject
  - Sent timestamp

✅ Compose Email:
- Add recipients manually or upload CSV / TXT
- CSV parsing & email validation
- Configure:
  - Start time
  - Delay between emails
  - Hourly sending limit


## ⚙️ Backend Architecture Overview

### 📌 Scheduling Logic
- Email requests are **stored in PostgreSQL**
- Jobs are **enqueued as BullMQ delayed jobs**
- **No cron jobs** are used for scheduling

---

### 🔁 Persistence on Restart
- BullMQ persists jobs in **Redis**
- Database stores **job metadata and recipient state**

**On server restart:**
- Future jobs continue normally
- No duplicate emails are sent
- Scheduling does **not reset from Day 1**

---

### ⚡ Worker Concurrency
```
WORKER_CONCURRENCY=5

```
Multiple emails can be processed safely in parallel.

## 🚦 Rate Limiting (Emails per Hour)
```
MAX_EMAILS_PER_HOUR=200
```
- Implemented using **Redis-backed counters**
- Safe and consistent across **multiple workers**

**When the limit is exceeded:**
- Emails are **not dropped**
- Jobs are **rescheduled to the next available hour window**
- Job execution order is preserved as much as possible

## ⚠️ Assumptions & Trade-offs
- A **global hourly rate limit** is used instead of per-sender limits
- **Ethereal Email** is used in place of a real SMTP provider
- The rich text editor toolbar is **UI-only** (no formatting logic applied)
- The BullMQ worker is **started manually** and documented clearly




