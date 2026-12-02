# Deploy — AI Voice Mock Interview

Do this yourself, in order. Nothing here deploys anything on its own. Estimated time: about 30 minutes the first time.

## What goes where

- Frontend (React + Vite, `client/` folder) goes to Vercel.
- Backend (Node + Express, `server/` folder) goes to Render.
- Database (MongoDB) goes to MongoDB Atlas free tier.

## Step 1 — MongoDB Atlas (free cluster)

1. Go to https://cloud.mongodb.com and sign in (or create a free account).
2. Create a free cluster (M0). Pick any region close to India. Wait until the cluster says it is ready.
3. In Database Access, create a database user with a username and a password you make up. Keep the password safe — you will paste it once in the next steps.
4. In Network Access, add `0.0.0.0/0` (allow access from anywhere). This is for the demo; Render has no fixed IP on the free tier.
5. In the cluster, press Connect, choose Drivers, copy the connection string. It looks like this (placeholder only, not a real URI):

```text
mongodb+srv://<username>:<password>@<cluster>.mongodb.net/ai-mock-interview?retryWrites=true&w=majority
```

Replace `<username>`, `<password>` and `<cluster>` with your real values. This string is your `MONGODB_URI`.

## Step 2 — Render (backend)

1. Go to https://dashboard.render.com and sign in. Push the project to GitHub first if it is not there yet.
2. Create a New Web Service, connect the repo, and set these values:
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: Node
3. Add these environment variables (names exactly as written, values are yours):

| Name | Value |
| --- | --- |
| `PORT` | `10000` (Render sets its own port; the server reads `process.env.PORT`) |
| `MONGODB_URI` | Your Atlas connection string from Step 1 |
| `GEMINI_API_KEY` | Your Gemini API key |
| `CLIENT_URL` | Your Vercel URL from Step 3 (add it after Step 3, then redeploy) |
| `NODE_VERSION` | `22` |

4. Create the service and wait for the deploy to finish. Note the service URL, for example `https://ai-voice-mock-interview-server.onrender.com` (your real URL will be different). Open `<your-render-url>/health` in the browser — it must return `{"status":"ok","day":1}`.

## Step 3 — Vercel (frontend)

1. Go to https://vercel.com and sign in. Import the same repo.
2. Set these values:
   - Root Directory: `client`
   - Framework Preset: Vite
   - Build Command: `npm install && npm run build`
   - Output Directory: `dist`
3. Add this environment variable:

| Name | Value |
| --- | --- |
| `VITE_API_URL` | Your Render URL from Step 2, for example `https://ai-voice-mock-interview-server.onrender.com` |

4. Deploy. Note the Vercel URL, for example `https://ai-voice-mock-interview.vercel.app` (your real URL will be different).
5. Go back to Render, set `CLIENT_URL` to your Vercel URL, and redeploy the backend so the browser is allowed to call it.

## Step 4 — Check the deployed app

1. Open the Vercel URL in Chrome.
2. Run one full interview end to end: setup, one voice answer, Submit, End, Evaluate, View Report.
3. If the browser blocks a call, check two things: `VITE_API_URL` on Vercel points at the Render URL, and `CLIENT_URL` on Render points at the Vercel URL. Fix the wrong one and redeploy that side.

## Environment variables (full list)

Server (`server/.env.example`):

| Name | Example placeholder |
| --- | --- |
| `PORT` | `5000` |
| `MONGODB_URI` | `mongodb://localhost:27017/ai-mock-interview` (local) or your Atlas URI (deployed) |
| `CLIENT_URL` | `http://localhost:5173` (local) or your Vercel URL (deployed) |
| `GEMINI_API_KEY` | `YOUR_GEMINI_API_KEY_HERE` |

Client (`client/.env.example`):

| Name | Example placeholder |
| --- | --- |
| `VITE_API_URL` | `http://localhost:5000` (local) or your Render URL (deployed) |

No real key or password is written anywhere in this repo. The `.env` files are local only and are never committed.

## Secrets check (run before every push)

Run these from the project root. Every command must print nothing (no matches) except the `.env.example` placeholder lines, which are safe.

```bash
grep -r "GEMINI_API_KEY=" --include="*.js" --include="*.jsx" --include="*.json" --include="*.md" . | grep -v "YOUR_GEMINI_API_KEY_HERE" | grep -v "node_modules" | grep -v "/dist/"
grep -ri "mongodb+srv://[^ ]*:[^ @]*@" --include="*.js" --include="*.jsx" --include="*.json" --include="*.md" . | grep -v "<username>" | grep -v "node_modules" | grep -v "/dist/"
git ls-files | grep -E "(^|/)\.env$"
git status --porcelain
```

What each check means:

- First command: no file sets a real Gemini key. The only allowed line is `GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE` in `server/.env.example`.
- Second command: no file contains a real Atlas connection string with a password. The only allowed line is the `<username>` placeholder in this file.
- Third command: no `.env` file is tracked by git. A local `.env` on your own machine is normal and expected — it is blocked by `.gitignore` and must never appear in `git ls-files` or `git status`.
- Fourth command: `git status` shows what would be committed. Confirm no `.env`, `node_modules`, `dist`, or database file is listed. `.gitignore` already blocks `.env`, `node_modules/`, `dist/` and `*.db`.
