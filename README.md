# QuizIn UI

Node + React app built with [Next.js](https://nextjs.org/) 16 and React 19.

Multiplayer quiz game: create a room, invite friends with a 6-letter code, and play **Classic**, **Geography**, or **Undercover** together. The host configures the room; scores and state sync in real time via Socket.IO. The UI supports English, French, and Spanish (Classic questions come from locale banks built from `socket-server/data/trivia/{en,fr,es}`).

## Requirements

- Node.js 22+

## Getting started

Install dependencies, then run **two** processes (UI + socket server):

```bash
npm install

# Terminal 1 — Next.js app
npm run dev

# Terminal 2 — real-time game server (port 4000)
npm run dev:socket
```

Open [http://localhost:3000](http://localhost:3000) and click **Start a quiz**, or go directly to [http://localhost:3000/play](http://localhost:3000/play).

## Environment

| Variable | Default | Description |
| -------- | ------- | ----------- |
| `NEXT_PUBLIC_SOCKET_URL` | *(dev: `127.0.0.1:4000`)* | Browser Socket.IO URL. On Vercel set this to your long-running socket host |
| `QUIZIN_SOCKET_URL` | `http://127.0.0.1:4000` | Backend URL used by Next.js to proxy `/socket.io` |
| `QUIZIN_SOCKET_PORT` | `4000` | Socket listen port (Render uses `PORT` first) |
| `NEXT_PUBLIC_APP_ORIGIN` | `http://localhost:3000,…` | Extra allowed CORS origins for direct socket connections |
| `QUIZIN_SOCKET_IDLE_MS` | `1800000` | Disconnect idle clients (`0` to disable) |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` (dev) | Canonical site URL for sitemap, Open Graph, and JSON-LD (no trailing slash) |
| `GOOGLE_SITE_VERIFICATION` | *(unset)* | Google Search Console HTML tag verification token |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | *(unset)* | Clerk publishable key (auth UI). Guests still work without it |
| `CLERK_SECRET_KEY` | *(unset)* | Clerk secret (Next.js + socket JWT verify) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/sign-in` | Clerk sign-in path |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-up` | Clerk sign-up path |
| `DATABASE_URL` | *(unset)* | Neon Postgres (profiles, history, favorites, credits, **question error reports**) |
| `STRIPE_SECRET_KEY` | *(unset)* | Stripe secret key (Checkout + webhooks; direct Stripe, not Clerk Billing) |
| `STRIPE_WEBHOOK_SECRET` | *(unset)* | Stripe webhook signing secret |
| `STRIPE_PRICE_PREMIUM_MONTHLY` | *(unset)* | Stripe Price ID for Premium (€5/month EUR) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | *(unset)* | Stripe publishable key (optional for hosted Checkout) |
| `QUESTION_FEEDBACK_ADMIN_KEY` | *(unset)* | Shared secret for `/api/admin/question-reports` and `/admin/question-reports` (Next.js) |
| `WEB3FORMS_ACCESS_KEY` | *(unset)* | Socket only — free email on question reports ([Web3Forms](https://web3forms.com), **250/month**). Inbox = email used when creating the key |
| `REPORT_NOTIFY_EMAIL` | `reports@quizin.app` | Socket only — optional Web3Forms form “from” field (not the inbox) |

Copy [`.env.example`](.env.example) to `.env.local` for Next.js. The socket server loads `.env` / `.env.local` via `socket-server/loadEnv.js`, so the same `CLERK_SECRET_KEY` and `DATABASE_URL` are available to both processes locally. Set `WEB3FORMS_ACCESS_KEY` on the **socket** host for email pings.

## Auth, profiles & database

QuizIn supports **guest play** and optional **accounts**. Passwords are never stored in this repo — [Clerk](https://clerk.com) handles sign-in (email + OAuth). App data (profiles, history, favorites, credits) lives in **Postgres** (recommended: [Neon](https://neon.tech)) via **Prisma**.

### What guests vs signed-in users can do

| | Guest | Signed in |
| --- | --- | --- |
| Create / join / play rooms | Yes | Yes |
| Persistent display name & avatar | No (entered each time) | Yes (`/profile`) |
| Game history & credits | No | Yes (saved when a match ends) |
| Favorites (e.g. quiz modes) | Sign-in required | Yes (free: 1 max; premium: unlimited) |
| Premium (€5/month) | — | Stripe Checkout from `/profile`; webhooks set `UserProfile.plan` |

### How it fits together

1. **Next.js (Vercel)** — `ClerkProvider`, sign-in/up UI, `/profile`, and `/api/me*` / `/api/stripe/*` routes.
2. **Clerk** — issues session tokens; middleware protects `/profile`, `/api/me*`, and Stripe checkout/portal. `/play` stays public. Webhooks are signature-verified only.
3. **Socket.IO** — optional JWT on connect (`socket.auth.token`). If valid, the player gets a `userId`; guests omit the token and play as today.
4. **Neon + Prisma** — schema in [`prisma/schema.prisma`](prisma/schema.prisma): `UserProfile`, `GameResult`, `Favorite`.
5. **Stripe** — Checkout + Customer Portal + webhooks sync `UserProfile.plan` (direct Stripe; not Clerk Billing).

On first API call after sign-in, the app **upserts** a `UserProfile` from the Clerk user id. The lobby prefills name/avatar from that profile when signed in.

### Clerk app settings (dashboard)

Create a **Consumer** application (not B2B). Recommended sign-in options:

- Email (password or email code)
- Google OAuth

Set paths to `/sign-in` and `/sign-up`, and allow `http://localhost:3000` plus your Vercel URL.

You can also link the project with the [Clerk CLI](https://clerk.com/docs/cli): `clerk auth login` then `clerk init` (keys are written to `.env.local`).

### Local database setup

```bash
# After DATABASE_URL is set in .env.local (Neon `neon link` / `neon deploy` can write it)
npm run db:push      # create/sync tables
npm run db:studio    # optional Prisma Studio UI
```

`npm run db:push` loads `.env.local` (Prisma alone only auto-loads `.env`).

### Stripe Premium (direct billing)

Premium is billed through **your Stripe account** (not Clerk Billing).

1. In [Stripe Dashboard](https://dashboard.stripe.com) (test mode first), create product **QuizIn Premium** with a recurring price **€5.00 / month**.
2. Set `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PREMIUM_MONTHLY`, and optionally `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` in `.env.local`.
3. Local webhooks: run `npm run dev:all` (Next + socket + Stripe listen), or:
   `stripe listen --forward-to localhost:3000/api/stripe/webhook --events checkout.session.completed,customer.subscription.updated,customer.subscription.deleted,invoice.paid,invoice.payment_failed`
   and set `STRIPE_WEBHOOK_SECRET` from the CLI output.
4. Production: add a webhook endpoint to `https://<your-domain>/api/stripe/webhook` for `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`.
5. Enable the Customer Portal in Stripe so **Manage billing** on `/profile` can cancel or update payment methods.

`npm run build` / `postinstall` run `prisma generate` so the client stays in sync.

### Deploy (Vercel + Render)

Split hosting: **Vercel** for Next.js; **Render** for the Socket.IO process ([`render.yaml`](render.yaml)). Do **not** run rooms on Vercel serverless — they will not survive across invocations.

#### 1. Vercel (Next.js)

Production app: **https://quizin-ui.vercel.app** (project `quizin-ui` under the Vercel team).

1. Import the GitHub repo at [vercel.com/new](https://vercel.com/new) (framework: Next.js), or deploy with `npx vercel --prod` after `npx vercel login`.
2. Add environment variables (Production + Preview as needed):

| Variable | Notes |
| -------- | ----- |
| `NEXT_PUBLIC_SITE_URL` | Final app URL, e.g. `https://quizin-ui.vercel.app` |
| `NEXT_PUBLIC_SOCKET_URL` | Render socket URL (set after step 2), e.g. `https://quizin-socket.onrender.com` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` | From Clerk dashboard |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` / `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-in`, `/sign-up` |
| `DATABASE_URL` | Neon connection string |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `STRIPE_PRICE_PREMIUM_MONTHLY` | Stripe Premium billing |
| `GOOGLE_SITE_VERIFICATION` / `NEXT_PUBLIC_GA_ID` | Optional |

3. Deploy. Note the deployment URL for CORS on Render.
4. In Clerk, allow that Vercel URL (and custom domain if any) as an authorized origin / redirect URL.

CLI (after `npx vercel login`): `npx vercel` then `npx vercel --prod`; set secrets with `npx vercel env add`.

#### 2. Render (socket server)

Production socket: **https://quizin-socket.onrender.com** (health: `/health`).

Render needs a GitHub repo it can fetch. If the org repo is private and not linked in Render, use a personal mirror (e.g. [SanDiego1809/quizIn-ui](https://github.com/SanDiego1809/quizIn-ui)) or connect the org in the Render Dashboard → Account → GitHub.

1. [Render Dashboard](https://dashboard.render.com) → **New** → **Blueprint** (uses [`render.yaml`](render.yaml)), **or** **Web Service** manually:
   - **Build:** `npm install`
   - **Start:** `npm run start:socket`
   - **Health check:** `/health`
2. Set env vars on the service:

| Variable | Notes |
| -------- | ----- |
| `NODE_ENV` | `production` (Blueprint already sets this) |
| `NEXT_PUBLIC_APP_ORIGIN` | Vercel URL(s), comma-separated — e.g. `https://quizin-ui.vercel.app` |
| `DATABASE_URL` | Same Neon string as Vercel (durable question reports) |
| `CLERK_SECRET_KEY` | Same as Vercel (socket JWT verify) |
| `WEB3FORMS_ACCESS_KEY` | Optional — email on new question reports (250/month free; DB still saves after cap) |
| `REPORT_NOTIFY_EMAIL` | Optional — Web3Forms form metadata only |

Render injects `PORT`; the socket server listens on `PORT` or `QUIZIN_SOCKET_PORT` (default `4000`).

#### 3. Cross-link the two hosts

1. Copy the Render service URL → Vercel env `NEXT_PUBLIC_SOCKET_URL` → redeploy Vercel.
2. Confirm Render `NEXT_PUBLIC_APP_ORIGIN` includes every browser origin that loads the app (Vercel URL + custom domain).
3. Smoke-test: open the Vercel URL → Start a quiz → room create/join over WebSocket.

In **development**, the browser connects to `http://127.0.0.1:4000`. In **production**, the browser uses `NEXT_PUBLIC_SOCKET_URL` (same-origin `/socket.io` rewrites alone are not enough across hosts).

## SEO & Google Search Console

Marketing routes are indexable: `/`, `/play`, `/contact`, `/multiplayer-quiz`, `/classic-quiz`, `/geography-quiz`. The app exposes:

- **`/sitemap.xml`** — generated from `app/sitemap.js`
- **`/robots.txt`** — allows crawlers and points to the sitemap
- **Metadata** — titles, descriptions, Open Graph, and Twitter cards via `lib/site/metadata.js`
- **JSON-LD** — structured data on the home and contact pages

After deploy:

1. Set **`NEXT_PUBLIC_SITE_URL`** to your production URL (e.g. `https://quizin.example.com`).
2. Open [Google Search Console](https://search.google.com/search-console), add your property, and choose the **HTML tag** verification method.
3. Copy the `content` value from the meta tag and set **`GOOGLE_SITE_VERIFICATION`** in your hosting environment, then redeploy.
4. In Search Console, submit **`https://your-domain/sitemap.xml`**.

Landing pages link to `/play` (and `/play?mode=classic` or `geography`) so campaign URLs pre-select a game mode when creating a room.

You still need **`npm run dev:socket`** running in a second terminal.

If you see a connection error, restart **both** terminals after pulling changes (`npm run dev` and `npm run dev:socket`).

## Project layout

```
prisma/                     Postgres schema (UserProfile, GameResult, Favorite)
app/
  play/                     Multiplayer quiz UI
  profile/                  Account profile, history, favorites
  sign-in/, sign-up/        Clerk hosted auth pages
  api/me/                   Profile / history / favorites APIs
  api/stripe/               Checkout, Customer Portal, webhooks
socket-server/              Real-time game server
  server.js                 Entry point (+ Clerk JWT middleware)
  lib/clerkAuth.js          Optional session verify on connect
  lib/persistGameResults.js Write history/credits for signed-in players
  lib/db.js                 Prisma client for the socket process
  modes/                    Game mode plugins (rules + payloads)
components/auth/            Header sign-in/up, session helpers
hooks/useQuizRoom.js        Client socket state (+ Clerk token sync)
hooks/usePlayerProfile.js   Prefill lobby from /api/me
lib/quiz/socket.js          Socket.IO client singleton
lib/db/                     Prisma helpers for Next.js API routes
lib/stripe/                 Stripe client + plan sync helpers
middleware.js               Clerk middleware (protects /profile, /api/me*, Stripe checkout/portal)
```

## Game modes

The app uses a **mode plugin** architecture so each game type can have its own rules, state shape, and UI without tangling everything in one file.

### How it works

**Server** — each mode is a module in `socket-server/modes/` that exports:

| Method | Purpose |
| ------ | ------- |
| `id`, `label` | Mode identifier and display name |
| `defaultSettings` | Default settings for new rooms |
| `settingsFields` | Lobby form metadata (labels, min, max, hints) |
| `sanitizeSettings(input)` | Validate/normalize settings from the client |
| `createInitialState()` | Mode-private state when a room is created |
| `start(room, ctx)` | Begin a game |
| `handleAction(room, action, ctx)` | Handle player actions (`submit_answer`, etc.) |
| `reset(room)` | Return room to lobby |
| `buildPayload(room, playerId)` | Build mode-specific fields for `quiz:room_state` |

**Room shape** on the server:

- **Shared shell** — `code`, `mode`, `phase`, `players`, `settings`, timers
- **Mode state** — `room.state` holds mode-private data (questions, scores, etc.)

**Handlers** stay thin: they validate auth (host, in room, phase) then call `getMode(room.mode).start()` / `handleAction()` / `reset()`.

**Client** — `components/quiz/modes/ModeView.jsx` picks a view component from `lib/quiz/modes/` based on `room.mode`. Shared pieces (lobby, room code, player list) can be reused across modes.

### Socket events

| Event | Description |
| ----- | ----------- |
| `quiz:room_create` | Create room (`{ name, mode? }` — `mode` defaults to `"classic"`) |
| `quiz:room_join` | Join room with code and name |
| `quiz:room_config` | Host updates mode/settings in lobby (`{ roomCode, mode?, settings? }`) |
| `quiz:game_start` | Host starts game (`{ roomCode }` — uses current room settings) |
| `quiz:game_action` | Generic player action (`{ roomCode, action: { type, … } }`) |
| `quiz:answer_submit` | Shortcut for classic mode (`{ roomCode, optionIndex }`) |
| `quiz:game_reset` | Host resets room to lobby |
| `quiz:room_state` | Server pushes full room state to each player |

### Adding a new mode

1. **Server logic** — create `socket-server/modes/yourmode/`:
   - `logic.js` — rules, scoring, phase transitions
   - `payload.js` — what the client needs to render
   - `index.js` — export the mode object (see `classic/index.js`)

2. **Register on server** — add to `socket-server/modes/index.js`:

   ```js
   const yourmode = require("./yourmode");
   const MODES = { classic, yourmode };
   ```

3. **Client UI** — create `components/quiz/modes/yourmode/YourModeView.jsx` and register it in `lib/quiz/modes/index.js`.

4. **Create rooms** — pass `mode: "yourmode"` when emitting `quiz:room_create`, or add a mode picker to the lobby.

5. **Actions** — use `quiz:game_action` with mode-specific `action.type` values handled in your mode's `handleAction()`.

Each mode can also export `settingsFields` (labels, min/max) so the waiting room can render a settings form for the host. Non-hosts see a read-only summary. Changes are synced with `quiz:room_config` before the host clicks **Start**.

## Scripts

| Command | Description |
| ------- | ----------- |
| `npm run dev` | Start Next.js development server |
| `npm run dev:socket` | Start the quiz Socket.IO server |
| `npm run build` | `prisma generate` + production Next.js build |
| `npm run start` | Start production Next.js server |
| `npm run lint` | Run ESLint |
| `npm test` | Run Node unit tests (locale sync + mode logic) |
| `npm run db:push` | Push Prisma schema to Postgres (Neon) |
| `npm run db:studio` | Open Prisma Studio |

## Live game modes

| Mode | How it plays |
| ---- | ------------ |
| **Classic** | Shared multiple-choice trivia; host sets question count, timer, teams, Premium scoring options. Question language follows the UI language (EN/FR/ES banks from OpenTriviaQA-format category files). |
| **Geography** | Find countries (or flags/capitals) on an interactive map. Country names localize in en/fr/es. |
| **Undercover** | Social deduction with civilian/undercover words (localized), clues, and votes. Optional Mr White / Fool / Detective. |

Pick the mode on the home page; the lobby locks that mode and only exposes settings.

## How a Classic game works

1. **Create or join** a room with your name (from home → Classic, or `/play?mode=classic`).
2. The **host** adjusts settings and starts when everyone is ready.
3. All players get the **same questions**, one at a time (default 4; Premium hosts can go longer).
4. Pick an answer before the timer runs out (30s default; 0 = no timer).
5. When everyone has answered (or time is up), the next question appears.
6. After the last question, see the **leaderboard** and answer key. Players can rate difficulty or report bad questions.

## Admin: question reports

Players can flag a bad question (or translation) in Classic, Geography, and Undercover. Each report:

1. Appends to `socket-server/data/question-error-reports.jsonl` and, when `DATABASE_URL` is set, creates a `QuestionErrorReport` row (includes **question language** `en`/`fr`/`es`).
2. Optionally emails you via **Web3Forms** if `WEB3FORMS_ACCESS_KEY` is set on the **socket** server (free tier **250 submissions/month**). Past that limit, or if email fails, the report **stays in Postgres** — email is best-effort only.
3. Is listed at [`/admin/question-reports`](http://localhost:3000/admin/question-reports) with `QUESTION_FEEDBACK_ADMIN_KEY`, or via `GET /api/admin/question-reports`. The admin page shows community hard/easy votes, filters open vs resolved reports, and can mark a report resolved (`PATCH /api/admin/question-reports`).

After pulling schema changes, run `npm run db:push` so `QuestionErrorReport.resolvedAt` exists.

Create a free Web3Forms key at [web3forms.com](https://web3forms.com) with your inbox email, then set `WEB3FORMS_ACCESS_KEY` on the socket host.
