# Ball Knowledge

Real-time multiplayer football trivia card game — 2–6 players, UNO-style hand management, live footballer naming.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + TypeScript |
| Styling | Tailwind CSS + Framer Motion |
| State | Zustand |
| Backend | Node.js + Express + Socket.IO |
| Real-time | WebSockets (Socket.IO) |
| Cache/DB | Redis via Upstash |
| Auth | Clerk (optional, guest play works) |
| Analytics | PostHog |
| Deploy | Vercel (client) + Railway (server) |

---

## Local Setup

### Prerequisites
- Node.js 18+
- npm 9+

### 1. Install dependencies

```bash
npm run install:all
```

This installs root, server, and client dependencies.

### 2. Configure environment

**Server** — copy and fill in your keys:
```bash
cp server/.env.example server/.env
```

Required variables:
```
PORT=3001
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Optional (enables footballer API lookups):
```
RAPIDAPI_KEY=your_key_here
RAPIDAPI_HOST=api-football-v1.p.rapidapi.com
```

Optional (enables Redis persistence + leaderboard):
```
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...
```

**Client** — copy and fill in:
```bash
cp client/.env.example client/.env
```

```
VITE_SERVER_URL=http://localhost:3001
```

Optional:
```
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_POSTHOG_KEY=phc_...
```

### 3. Start development

```bash
npm run dev
```

This starts both the server (`:3001`) and client (`:5173`) concurrently.

Open `http://localhost:5173` in **two separate browser windows** (or devices on the same network) to test multiplayer.

---

## Environment Variables

### Server (`server/.env`)

| Variable | Required | Description |
|---|---|---|
| `PORT` | Yes | Server port (default 3001) |
| `CLIENT_URL` | Yes | Frontend origin for CORS |
| `NODE_ENV` | Yes | `development` or `production` |
| `RAPIDAPI_KEY` | No | API-Sports key for live footballer lookups |
| `RAPIDAPI_HOST` | No | `api-football-v1.p.rapidapi.com` |
| `UPSTASH_REDIS_REST_URL` | No | Upstash Redis REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | No | Upstash Redis REST token |
| `CLERK_SECRET_KEY` | No | Clerk backend secret |

### Client (`client/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_SERVER_URL` | Yes | Backend WebSocket/API URL |
| `VITE_CLERK_PUBLISHABLE_KEY` | No | Clerk frontend key |
| `VITE_POSTHOG_KEY` | No | PostHog project API key |
| `VITE_POSTHOG_HOST` | No | PostHog host (default: app.posthog.com) |

---

## Development Workflow

```bash
# Start everything
npm run dev

# Type check both projects
cd server && npm run typecheck
cd client && npm run typecheck

# Build for production
npm run build
```

### Project structure

```
ball-knowledge/
├── shared/
│   └── types.ts              # Shared TypeScript interfaces
├── server/
│   ├── src/
│   │   ├── index.ts          # Express + Socket.IO bootstrap
│   │   ├── config/env.ts     # Environment config
│   │   ├── game/
│   │   │   ├── deck.ts       # Deck building + shuffle
│   │   │   ├── GameRoom.ts   # Core game state machine
│   │   │   ├── GameManager.ts # Room management + matchmaking
│   │   │   └── validation.ts  # Footballer answer validation
│   │   ├── services/
│   │   │   ├── redis.ts      # Redis client helpers
│   │   │   ├── footballApi.ts # Player index + API-Sports
│   │   │   └── leaderboard.ts # Leaderboard Redis operations
│   │   ├── socket/
│   │   │   └── handlers.ts   # All socket event handlers
│   │   └── routes/
│   │       ├── health.ts
│   │       └── leaderboard.ts
│   └── railway.json
├── client/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── store/gameStore.ts  # Zustand global state
│   │   ├── hooks/useGame.ts    # Socket event wiring
│   │   ├── lib/
│   │   │   ├── socket.ts
│   │   │   ├── posthog.ts
│   │   │   └── utils.ts
│   │   ├── components/
│   │   │   ├── Home/
│   │   │   ├── Lobby/
│   │   │   ├── Game/
│   │   │   ├── WinScreen/
│   │   │   └── ui/
│   │   └── pages/
│   │       └── Leaderboard.tsx
│   └── vercel.json
└── package.json               # Root scripts using concurrently
```

---

## Deploying to Vercel (Frontend)

1. Push your repo to GitHub
2. Import the project on [vercel.com](https://vercel.com)
3. Set **Root Directory** to `client`
4. Set **Build Command** to `npm run build`
5. Set **Output Directory** to `dist`
6. Add environment variables:
   - `VITE_SERVER_URL` → your Railway backend URL (e.g. `https://ball-knowledge.railway.app`)
   - `VITE_CLERK_PUBLISHABLE_KEY` (optional)
   - `VITE_POSTHOG_KEY` (optional)
7. Deploy — the `vercel.json` in `/client` handles SPA routing

---

## Deploying to Railway (Backend)

1. Create a new Railway project
2. Connect your GitHub repo
3. Set **Root Directory** to `server`
4. Railway auto-detects Node.js via `railway.json`
5. Add environment variables in Railway dashboard:
   - `PORT=3001`
   - `CLIENT_URL=https://your-vercel-app.vercel.app`
   - `NODE_ENV=production`
   - `RAPIDAPI_KEY` (optional but recommended for live validation)
   - `RAPIDAPI_HOST=api-football-v1.p.rapidapi.com`
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
6. Railway runs `npm run build && npm start`

### Upstash Redis setup

1. Create a free database at [upstash.com](https://upstash.com)
2. Copy the **REST URL** and **REST Token**
3. Add both to Railway environment variables

---

## Game Rules Summary

- Each player starts with **7 cards**
- **2–3 centre piles** are initialised with starting attribute cards
- Players **buzz in** to claim first turn
- On your turn: **play an attribute card** onto a pile, then name a real footballer who matches all active pile attributes
- **Correct answer** → card stays, turn passes
- **Wrong answer** → draw 2 cards, turn passes
- **Timer expires** → draw 1 card, turn passes
- **First to empty hand wins**

### Action Cards

| Card | Effect |
|---|---|
| BLOCK | Removes a chosen pile from play |
| SWITCH PLAY | Reverses turn direction |
| YELLOW CARD | Next player draws 1 and misses a turn |
| RED CARD | Next player draws 3 and misses a turn |
| EXTRA TIME | Resets your current timer to full |

---

## Footballer Validation

Validation is **server-side only**. The server:

1. Normalises the name (trim, lowercase, strip accents)
2. Fuzzy-matches against a 55+ player seed index (Fuse.js, threshold 0.35)
3. Falls back to live API-Sports lookup if no match found
4. Checks all active pile attributes against player data
5. Returns `valid`, `resolvedName`, and `reason`

The seed index covers top players from all major leagues and is fast enough for live play without an API key — the API call is a silent enhancement.

---

## Adding Expansion Packs

1. Add a new `DeckConfig` object to `server/src/game/deck.ts` → `AVAILABLE_PACKS`
2. Add the pack UI entry to `client/src/components/Lobby/packConfig.ts`
3. The pack selector in the lobby will automatically show it

---

## Analytics Events (PostHog)

| Event | When |
|---|---|
| `game_started` | Host starts a game |
| `card_played` | Any card is played |
| `correct_answer` | Valid footballer named |
| `wrong_answer` | Invalid or already-used footballer |
| `game_won` | Game ends with a winner |
