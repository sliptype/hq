# HQ — Personal AI Chief of Staff

HQ is a personal AI chief-of-staff built for Sebastian ("Finnuh"). It continuously understands your schedule, travel plans, shows, deadlines, and priorities — then proactively organizes your life with minimal manual input.

## Features

- **Daily AI Briefings** — Every morning, HQ generates a prioritized briefing: what's happening today, upcoming shows, missing logistics, deadlines, and potential issues
- **Weekly Planning** — Sunday evening review of the next 14 days with conflict detection and priority recommendations
- **Shows Tracker** — Full database of upcoming shows with venue, city, date, set time, lodging status, payment status, and travel requirements
- **AI Itinerary Builder** — Click one button on any show and HQ builds a complete travel itinerary as an experienced tour manager would
- **Travel Management** — Track flights, hotels, car rentals, and ground transport linked to specific shows
- **Task Manager** — Prioritized task list organized by urgency (urgent/high/medium/low) and category (music, touring, business, personal)
- **Reminders** — Persistent reminders for passport renewals, lease renewals, tax deadlines, vet appointments, and more
- **Google Calendar Sync** — View upcoming events and detect scheduling conflicts
- **HQ Chat** — Natural language interface: "What's next?", "Plan my week.", "Build an itinerary for Lost Lands."

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Database**: SQLite + Prisma ORM
- **Auth**: NextAuth v5 (Google OAuth)
- **AI**: OpenAI GPT-4o
- **Calendar**: Google Calendar API
- **UI**: Tailwind CSS v4 + Radix UI + custom dark theme

## Setup

### 1. Clone and install

```bash
cd hq
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in `.env`:
- `NEXTAUTH_SECRET` — generate with `openssl rand -base64 32`
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — from [Google Cloud Console](https://console.cloud.google.com/)
  - Enable: Google Calendar API, Google People API
  - Add OAuth redirect: `http://localhost:3000/api/auth/callback/google`
  - Scopes: `openid`, `email`, `profile`, `https://www.googleapis.com/auth/calendar`
- `OPENAI_API_KEY` — from [OpenAI Platform](https://platform.openai.com/api-keys)

### 3. Initialize database

```bash
npm run db:migrate   # creates/updates schema
npm run db:seed      # loads sample shows, tasks, and reminders
```

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Usage

### Example Commands (in HQ Chat)

- `What's next?` — immediate priorities and upcoming show
- `Plan my week.` — full weekly planning brief
- `Build an itinerary for Lost Lands.` — AI-generated travel itinerary
- `What deadlines are approaching?` — upcoming task due dates
- `Do I have any scheduling conflicts?` — Google Calendar conflict check
- `What should I focus on today?` — today's top priorities
- `What logistics are still missing for upcoming shows?` — gaps in show planning
- `Summarize the next 30 days.` — complete schedule overview

### Daily Briefing

Click **"Daily Brief"** on the dashboard to generate an AI briefing with:
- Today's schedule
- Upcoming travel
- Important deadlines
- Open tasks
- Missing logistics flags

### Weekly Planning

Click **"Weekly Plan"** for the Sunday evening planning brief.

## Production Deployment

```bash
npm run build
npm start
```

For production, use a proper PostgreSQL database by updating `prisma.config.ts` and `lib/prisma.ts` accordingly. Consider deploying to Vercel, Railway, or similar platforms.

## Environment Variables Reference

| Variable | Description |
|---|---|
| `DATABASE_URL` | SQLite path or PostgreSQL connection string |
| `NEXTAUTH_URL` | App URL (e.g., `http://localhost:3000`) |
| `NEXTAUTH_SECRET` | Random secret for NextAuth |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret |
| `OPENAI_API_KEY` | OpenAI API key for GPT-4o |
