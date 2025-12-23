## AI Appointment Agent

AI-powered appointment setter built with Next.js, React, Tailwind, and the Vercel App Router. Configure company services, availability windows, and intake notes, then feed in lead context to generate booking-ready replies. When an `OPENAI_API_KEY` is provided the app calls OpenAI for natural language planning; without a key it falls back to an on-device heuristic response.

## Features

- Company console to manage services, availability, timezone, and lead-intake prompts
- Conversation workspace with chat-style history and quick prompt chips
- AI worker API (`/api/assistant`) that returns structured JSON for downstream tooling
- Appointment summary card that auto-populates service, time, location, and lead info
- Graceful offline fallback when OpenAI is not configured

## Getting Started

1. Install dependencies

   ```bash
   npm install
   ```

2. Configure environment variables

   ```bash
   cp .env.example .env.local
   # update OPENAI_API_KEY if you want live completions
   ```

3. Run locally

   ```bash
   npm run dev
   ```

   Visit [http://localhost:3000](http://localhost:3000) to use the agent.

## Quality Checks

- `npm run lint` – ESLint
- `npm run build` – production build verification

## Deployment

Ready for one-command deploys to Vercel:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-724d2a15
```

After deploy, confirm the production URL is serving the latest build:

```bash
curl https://agentic-724d2a15.vercel.app
```
