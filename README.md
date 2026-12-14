# GPTpress
From conversations to publications. Next.js (App Router) + Auth.js (Google) + @react-pdf/renderer. No database.

## Run locally
1. `npm install`
2. `cp .env.example .env.local` and fill in the values (below)
3. `npm run dev` → http://localhost:3000

## Google OAuth setup
1. Google Cloud Console → create/select a project → **APIs & Services → OAuth consent screen** (External, add your email as a test user while in testing).
2. **Credentials → Create credentials → OAuth client ID → Web application.**
3. Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://YOUR-DOMAIN/api/auth/callback/google`
4. Put the client ID/secret in `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`. Generate `AUTH_SECRET` with `npx auth secret`.

## Deploy to Vercel
Import the repo, add the same env vars (set `NEXTAUTH_URL` to your https URL), deploy. PDF generation uses `@react-pdf/renderer` (pure Node, no browser), so it runs in serverless functions. Routes set `maxDuration` (30s/60s); the 60s value needs a Vercel plan that allows it, otherwise lower it.

## API
- `POST /api/conversations/read` `{ shareUrl }` → `{ success, conversation }` (auth required)
- `POST /api/pdf/generate` `{ conversation }` → `application/pdf` attachment (auth required)
- `/api/auth/*` Auth.js (sign in, callback, session, sign out)
Errors: `{ success:false, error:{ code, message } }`.

## Structure
`lib/services/chat-retrieval.ts` (public share-page adapter, SSRF-safe), `conversation-parser.ts` (markdown → blocks), `pdf-generator.tsx`, `lib/validators/*`.

## Known limitations
- **Retrieval is best-effort.** It reads the public share page's embedded data. ChatGPT may change that format or block server requests; then GPTpress returns a clear error and never invents content. If it breaks, update only `chat-retrieval.ts`.
- PDFs use built-in Helvetica/Courier: Latin text only (other scripts show as `?`), and math is shown as plain text. Register Inter/Manrope TTFs with `Font.register` to extend this.
- Inline bold/italic/links are flattened to plain text.
- No rate limiting beyond auth; add one (e.g. Upstash) before public launch.
