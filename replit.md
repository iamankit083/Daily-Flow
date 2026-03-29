# DailyFlow — Habit Tracking App

## Overview

DailyFlow is a full-stack habit tracking web application built with React + Vite (frontend) and Express (backend).

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React 19 + Vite + TailwindCSS 4 + shadcn/ui
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)
- **AI**: OpenAI via Replit AI Integrations (gpt-5.2)
- **Charts**: Recharts
- **Auth**: Custom email/password (scrypt hashing, token sessions)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/      # Express API server
│   └── daily-flow/      # React + Vite frontend (served at /)
├── lib/
│   ├── api-spec/                       # OpenAPI spec + Orval codegen
│   ├── api-client-react/               # Generated React Query hooks
│   ├── api-zod/                        # Generated Zod schemas from OpenAPI
│   ├── db/                             # Drizzle ORM schema + DB connection
│   └── integrations-openai-ai-server/  # OpenAI AI integration (server)
└── scripts/             # Utility scripts
```

## Features

- **Auth**: Email/password signup and login, token stored in localStorage
- **Dashboard**: Streak counter, today's habits with checkboxes, calendar heatmap (365 days)
- **Habits**: Add/edit/delete with name, description, frequency (daily/weekly), color, emoji icon
- **Analytics**: Weekly bar chart, per-habit completion rates, streak stats
- **AI Coach**: Chat with GPT-5.2 using habit data as context, SSE streaming

## Database Schema

- `users` — email, passwordHash, name
- `sessions` — token-based sessions (sid, sess JSON, expire)
- `habits` — userId, name, description, frequency, color, icon, isActive
- `completions` — habitId, userId, completedDate (date)
- `coach_messages` — userId, role, content (chat history)

## API Routes

- `POST /api/auth/register` — create account
- `POST /api/auth/login` — login
- `POST /api/auth/logout` — logout
- `GET /api/auth/me` — get current user
- `GET /api/habits` — list habits
- `POST /api/habits` — create habit
- `PUT /api/habits/:id` — update habit
- `DELETE /api/habits/:id` — delete habit
- `GET /api/completions/today` — today's completions
- `POST /api/completions/toggle` — toggle habit done
- `GET /api/completions/heatmap` — 365-day heatmap data
- `GET /api/analytics/streaks` — streak stats
- `GET /api/analytics/weekly` — weekly bar chart data
- `GET /api/analytics/habit-progress` — per-habit progress
- `POST /api/ai-coach/chat` — SSE AI chat stream
- `GET /api/ai-coach/history` — conversation history

## Running

- API server: `pnpm --filter @workspace/api-server run dev`
- Frontend: `pnpm --filter @workspace/daily-flow run dev`
- DB push: `pnpm --filter @workspace/db run push`
- Codegen: `pnpm --filter @workspace/api-spec run codegen`
