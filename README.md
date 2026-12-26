# HIDHO

### Connecting people, across the world.

HIDHO is a browser-based meeting app for teams, classrooms, organizations, and families. Create a room, share its invite, and meet with live video, voice, screen sharing, and chat.

Built with Next.js, NestJS, Supabase, and LiveKit. The name is inspired by the Afaan Oromoo concept of bringing people together.

## See HIDHO

| Landing page | Dashboard |
| --- | --- |
| ![HIDHO landing page](documentation/screenshots/01-landing-page.png) | ![HIDHO dashboard](documentation/screenshots/02-user-dashboard.png) |

| Meeting room | Live two-person call |
| --- | --- |
| ![HIDHO meeting room](documentation/screenshots/03-meeting-room-lobby.png) | ![HIDHO live two-person video call](documentation/screenshots/04-live-two-user-call.png) |

## Features

- **Accounts:** Supabase email/password authentication, optional Google sign-in, profiles, and avatar uploads.
- **Meetings:** Create instant or scheduled rooms; join by code, room ID, or invite link.
- **Live media:** Camera, microphone, screen sharing, device selection, and participant controls.
- **Room collaboration:** Live chat, participant list, meeting lock, participant removal, and host end-call controls.
- **Responsive UI:** Works in modern desktop and mobile browsers.

## How it works

1. **Sign in:** The browser authenticates with Supabase Auth. The app uses the session token when it calls the API.
2. **Create or join a room:** The Next.js app sends meeting requests to `/api/v1`. Next.js forwards those requests to the NestJS backend, which verifies the Supabase token and reads or updates the meeting data in Supabase (or PostgreSQL through Prisma when configured).
3. **Get permission to join media:** After confirming the user is a meeting participant, the backend creates a LiveKit access token scoped to that room.
4. **Send and receive media:** Each browser connects to the configured LiveKit server and publishes its enabled camera, microphone, or screen-share tracks. LiveKit routes those tracks to other participants in the same room.
5. **Keep the room in sync:** The app uses Supabase Realtime for room and chat updates, while the API handles meeting actions and chat persistence.

```text
Browser ── Supabase Auth ──► Supabase
   │
   ├── /api/v1 ──► Next.js rewrite ──► NestJS API ──► Supabase / PostgreSQL
   │                                      └── issues room-scoped LiveKit token
   │
   └── WebRTC media ──► LiveKit SFU ──► other room participants
```

LiveKit is recommended for calls between different networks. If its credentials are unavailable, HIDHO can fall back to peer-to-peer WebRTC, but that fallback has no TURN relay and may not connect through some NATs or firewalls.

## Technology

| Area | Stack |
| --- | --- |
| Web app | Next.js 16, React 19, TypeScript, Tailwind CSS |
| API | NestJS 11, TypeScript |
| Identity and data | Supabase Auth, PostgreSQL, Realtime, Storage |
| Video and audio | LiveKit SFU; best-effort peer-to-peer WebRTC fallback |
| Database access | Supabase server client; optional Prisma connection |

## Run locally

### Prerequisites

- Node.js 20.9 or newer and npm
- A Supabase project
- A LiveKit Cloud project for reliable calls between users on different networks

### 1. Configure Supabase

In the Supabase Dashboard, open **SQL Editor** and run [`001_hidho_rls_triggers_realtime_storage.sql`](backend/prisma/sql/001_hidho_rls_triggers_realtime_storage.sql). This sets up the app's tables, row-level security, Realtime publication, triggers, and storage buckets.

### 2. Configure environment variables

Copy the root template:

```bash
cp .env.example .env
```

In the root `.env`, enter your Supabase project values:

```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPABASE_SECRET_KEY=your-supabase-secret-key
SUPABASE_JWKS_URL=https://YOUR_PROJECT_REF.supabase.co/auth/v1/.well-known/jwks.json
PORT=4000
FRONTEND_URL=http://localhost:3000
```

For reliable cross-network video and audio, also set the **matching** LiveKit values from **LiveKit Cloud → Settings → Keys**:

```env
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your-livekit-api-key
LIVEKIT_API_SECRET=your-full-livekit-api-secret
```

Use the complete, unmasked API secret. Keep Supabase secret/service-role keys, database passwords, and the LiveKit API secret in the root `.env` only; never put them in a `NEXT_PUBLIC_*` variable or commit them.

Create `frontend/.env.local` with browser-safe values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Replace every example value. The `.env.example` includes sample PostgreSQL URLs: replace `DATABASE_URL` and `DIRECT_URL` with real Supabase connection strings if using Prisma, or leave them empty to use the Supabase server client fallback. Do not leave the example connection strings in place.

### 3. Install and start

Install dependencies from the project root:

```bash
npm run install:all
```

Run the API and web app in separate terminals:

```bash
# Terminal 1: API at http://localhost:4000
npm run dev:backend
```

```bash
# Terminal 2: web app at http://localhost:3000
PORT=3000 npm run dev:frontend
```

Open [http://localhost:3000](http://localhost:3000). The frontend proxies `/api/v1` requests to the local API.

Check backend readiness at [http://localhost:4000/api/v1/health](http://localhost:4000/api/v1/health). For cross-network media, `integrations.livekitCredentialStatus` must be `valid`.

## Video and audio setup

For participants on different devices or networks, use LiveKit Cloud (or a correctly deployed LiveKit server) with valid credentials. HIDHO signs participant tokens on the backend; browsers connect to LiveKit directly for media.

If LiveKit credentials are missing or masked, HIDHO falls back to peer-to-peer WebRTC signaled through Supabase Realtime. This fallback uses STUN without a TURN relay. It can work on some networks, but NATs and firewalls may stop users from seeing or hearing each other. Sharing the web app through a tunnel does not relay video or audio.

Each participant must allow camera and microphone access and turn those devices on in the meeting. Use an HTTPS origin for camera and microphone access on phones and other non-localhost devices.

## Share with someone through a tunnel

1. Start the backend and frontend using the commands above.
2. Forward frontend port **3000** through an HTTPS tunnel and set its visibility to **Public** if guests should not need tunnel sign-in.
3. Keep backend port **4000** local. The Next.js frontend proxies API requests to it; do not make the API port public just to share the app.
4. Set `NEXT_PUBLIC_APP_URL` in `frontend/.env.local` and `FRONTEND_URL` in the root `.env` to the tunnel's exact origin. `FRONTEND_URL` can contain comma-separated origins, such as localhost and the tunnel URL.
5. Add `https://YOUR_TUNNEL_HOST/auth/callback` to **Supabase → Authentication → URL Configuration → Redirect URLs** if guests sign in through Google or email callbacks. Restart both servers after changing environment values.

The tunnel exposes the website, not a local LiveKit media server. Use reachable LiveKit Cloud credentials for video and audio between people on different networks.

## Common issues

| Symptom | What to check |
| --- | --- |
| `EADDRINUSE` on port 4000 when starting the frontend | Keep the backend on 4000; run the frontend with `PORT=3000 npm run dev:frontend`. |
| Health check says `masked_secret` or `invalid_credentials` | Put the full matching LiveKit API key and secret in the root `.env`, restart the backend, and check health again. Never share the secret in chat. |
| Participants join but cannot see or hear one another | Confirm LiveKit health is `valid`; both users should rejoin, allow camera/mic access, and enable their devices. The peer-to-peer fallback may fail across networks. |
| Phone cannot use camera or microphone | Open the site over HTTPS and grant the browser permission. |
| Google sign-in returns an error | Add the exact app callback URL to the Supabase Auth redirect allowlist and check the Google provider configuration. |

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run install:all` | Install frontend and backend dependencies |
| `npm run dev:frontend` | Start Next.js (use `PORT=3000` if port 4000 is inherited) |
| `npm run dev:backend` | Start NestJS in watch mode |
| `npm run build:frontend` | Build the web app |
| `npm run build:backend` | Build the API |
| `npm run lint:frontend` | Lint the web app |
| `npm run typecheck:backend` | Type-check the API |

## Project layout

```text
frontend/       Next.js app, UI, Supabase client, meeting media
backend/        NestJS API, Supabase services, LiveKit token service
shared/         Shared TypeScript types and constants
documentation/  Architecture, database, network guides, screenshots
```

## More documentation

- [Architecture](documentation/ARCHITECTURE.md)
- [Database, Prisma, and row-level security](documentation/STAGE3_DATABASE.md)
- [LiveKit and network setup](documentation/LIVEKIT_AND_NETWORK_SETUP.md)

