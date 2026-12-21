# AI Voice Generation — Frontend

Arabic, mobile-first voice generation application built with
Next.js, TypeScript, Tailwind CSS, Shadcn UI and TanStack Query.

The application supports Google authentication, provider setup,
Arabic script preparation, voice generation, pronunciation
correction, recording approval and recording history.

## Requirements

- Node.js 24
- npm
- Running AI Voice Generation backend
- Google OAuth Web Client ID

## Installation

```bash
npm ci
cp .env.example .env.local
```

## Environment configuration

```env
API_ORIGIN=http://localhost:3000
AUTH_COOKIE_NAME=voice_session
GOOGLE_CLIENT_ID=your-google-client-id
MAX_SCRIPT_LENGTH=10000
```

Keep the frontend script limit aligned with the backend.

The Google Client ID must match the backend's accepted OAuth
audience.

Never include provider credentials, database credentials,
encryption keys or OAuth client secrets in frontend environment
variables.

## Development

```bash
npm run dev
```

Frontend runs on http://localhost:3001.

The application forwards `/api/v1/*` requests to API_ORIGIN.

## Application routes

| Route         | Purpose                                     |
| ------------- | ------------------------------------------- |
| `/`           | Authenticated application entry             |
| `/sign-in`    | Google authentication                       |
| `/setup`      | Provider and voice onboarding               |
| `/studio`     | Generation, review and corrections          |
| `/recordings` | Saved recording history                     |
| `/settings`   | Provider credentials and account management |

## Architecture

- Server-side initial authentication and settings loading.
- TanStack Query hydration and account-scoped caching.
- Runtime API response validation through Zod.
- In-memory workflow tokens.
- Explicit confirmation before generation and correction.
- Server-Sent Events for generation progress.
- Revision-safe recording review and approval.
- Backend-provided Arabic error messages.
- Read-only recovery of interrupted approval responses.
- Mobile-first RTL interfaces and accessible controls.

## Quality checks

```bash
npm run typecheck
npm run lint -- --max-warnings=0
npm test
npm run build
```

Optional browser automation:

```bash
npx playwright install
npm run test:e2e
```

## Production configuration

- Configure HTTPS for the frontend and backend.
- Set API_ORIGIN to the production backend origin.
- Set AUTH_COOKIE_NAME to __Host-voice_session.
- Configure the backend FRONTEND_ORIGIN.
- Register the frontend origin in Google OAuth.
- Keep all backend secrets outside the frontend deployment.
- Verify that authenticated responses are never publicly cached.
- Ensure the hosting proxy supports SSE streaming and MP3 ranges.
- Confirm the hosting request-duration limits support generation.
- Verify that cookies are forwarded through the API rewrite.
- Keep the backend workflow process available throughout a session.

## Release smoke checks

1. Sign in using Google.
2. Verify onboarding and provider configuration.
3. Confirm voice preview playback.
4. Confirm generation preview can be cancelled without generation.
5. Run one short, explicitly authorized generation.
6. Verify live progress and audio playback.
7. Verify sentence playback and seeking.
8. Verify pronunciation correction and selective regeneration.
9. Approve and download the recording.
10. Confirm recording history and playback.
11. Verify history removal.
12. Verify settings persistence.
13. Verify browser Back protection for unsaved changes.
14. Verify logout and cross-tab account isolation.
15. Verify mobile Safari and Android Chrome.
16. Check that logs and monitoring contain no credentials or tokens.

Use a disposable account for destructive account-deletion checks.

## Rollback

Retain the previous known-good frontend and backend deployment
identifiers before releasing.

If critical authentication, generation, correction or playback
functionality fails, restore the previous frontend deployment and
verify the core smoke checks.

Deploy backward-compatible backend changes before frontend
features that depend on them.

Avoid restarting the workflow backend while users have active
generation sessions whenever possible.

## Operational limitations

Temporary workflow sessions and audio are held in backend memory.
A backend restart may invalidate an active workflow.

The frontend keeps workflow tokens in memory. A full browser
refresh may require starting a new workflow.

Saved recording metadata remains subject to backend retention
and provider history availability.
