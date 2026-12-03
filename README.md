# AI Voice Mock Interview

A voice mock interview app. The agent asks questions aloud, the candidate answers by voice, answers are transcribed and evaluated by AI, and a structured report is generated.

## Setup

Prerequisites: Node.js 22 and a local MongoDB running on `mongodb://localhost:27017`.

```bash
git clone <your-repo-url>
cd ai-voice-mock-interview
cd server
cp .env.example .env
npm install
npm run seed
npm start
```

The server prints `Server running on port 5000`. In a second terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). The seed script creates one demo session with 5 questions.

## Environment variables

Server (`server/.env.example`):

| Name | Example |
| --- | --- |
| `PORT` | `5000` |
| `MONGODB_URI` | `mongodb://localhost:27017/ai-mock-interview` |
| `CLIENT_URL` | `http://localhost:5173` |
| `GEMINI_API_KEY` | `YOUR_GEMINI_API_KEY_HERE` |

Client (`client/.env.example`):

| Name | Example |
| --- | --- |
| `VITE_API_URL` | `http://localhost:5000` |

For deploy values, see `DEPLOY.md`. Never commit a real key or password.

## Architecture overview

React + Vite frontend, Node.js + Express backend, MongoDB + Mongoose, Web Speech API for voice, Google Gemini (`gemini-2.5-flash`) for evaluation. Deployed as Vercel (frontend), Render (backend), MongoDB Atlas (database).

```text
Browser (Chrome, React app on Vercel)
  |
  | HTTPS / REST (VITE_API_URL)
  v
Express server (Render)
  |-- MongoDB Atlas (sessions, session_questions, answers, evaluations)
  |-- Gemini API (evaluation only, server-side key)
  |-- Question provider adapter (mock data today, MargdarshakAI source later)
```

The question provider is a single adapter file (`server/src/providers/questionProvider.js`). Only that file changes when the real MargdarshakAI question source is connected; the rest of the server never touches question data directly.

### Pages (browser routes)

| Path | Page |
| --- | --- |
| `/` | Setup — interview setup form and Past Interviews history |
| `/session/:id` | Session — the created session with its questions in order |
| `/interview/:id` | Interview — voice interview, resumes where you left off |
| `/session/:id/answers` | Answers — all answers, with edit and re-record |
| `/session/:id/complete` | Complete — counts, evaluation, links to Answers and Report |
| `/report/:id` | Report — structured report for the session |

Any other path goes back to `/`. Refreshing any page keeps you on that page.

## API routes

Base URL is the server root (locally `http://localhost:5000`).

| Method | Path | Purpose | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/health` | Server health check | 200 `{"status":"ok","db":"connected","uptimeSeconds":<number>}` | — |
| GET | `/` | Server running message | 200 text | — |
| GET | `/api/questions/available?topics=React,Node.js&difficulty=Hard` | How many questions match the topics and difficulty | 200 `{available}` | 400 invalid topics or difficulty |
| POST | `/api/sessions` | Create a session (topics, difficulty, count) | 201 `{session, questions}` | 400 invalid topics, difficulty or count |
| GET | `/api/sessions` | List sessions, latest first; each carries overallScore, answeredCount and skippedCount | 200 `{sessions}` | — |
| GET | `/api/sessions/:id` | Get one session | 200 `{session}` | 404 session not found |
| GET | `/api/sessions/:id/questions` | Get a session's questions in order | 200 `{questions}` | 404 session not found |
| POST | `/api/sessions/:id/answers` | Save an answer (or skip) for one question | 200 `{answer}` | 400 invalid input or question not in session; 404 session not found |
| GET | `/api/sessions/:id/answers` | Get a session's answers in question order | 200 `{answers}` | 404 session not found |
| POST | `/api/sessions/:id/complete` | Mark a session completed | 200 `{session, answeredCount, skippedCount, totalCount}` | 404 session not found |
| POST | `/api/sessions/:id/evaluate` | Evaluate all answered questions with Gemini | 200 `{evaluations, evaluatedCount, pendingCount, skippedCount}` | 500 `GEMINI_API_KEY` not set; 404 session not found |
| POST | `/api/sessions/:id/evaluations/retry` | Evaluate one answered question (body `{questionId}`) | 200 `{evaluation}` | 400 question not in session or answer not answered; 500 `GEMINI_API_KEY` not set; 404 session not found |
| GET | `/api/sessions/:id/evaluations` | Get a session's evaluations in question order | 200 `{evaluations}` | 404 session not found |
| GET | `/api/sessions/:id/report` | Get the structured report for a session | 200 `{session, counts, overallScore, summary, strengths, improvementAreas, items, isComplete}` | 404 session not found |
| DELETE | `/api/sessions/:id` | Delete a session and its questions, answers and evaluations | 200 `{deleted:true}` | 404 session not found |

## Database schema

MongoDB database `ai-mock-interview`, 4 collections. All models use Mongoose timestamps (`createdAt`, `updatedAt`).

**sessions**

| Field | Type | Notes |
| --- | --- | --- |
| topics | String[] | Required, from React, Node.js, DSA, System Design, SQL |
| difficulty | String | Required, Easy, Medium, Hard or Mixed |
| questionCount | Number | Required, min 1 |
| status | String | `created`, `active` or `completed`; default `created` |

**session_questions**

| Field | Type | Notes |
| --- | --- | --- |
| sessionId | ObjectId | Reference to sessions, indexed |
| questionId | String | Required, for example `react-1` |
| questionText | String | Required |
| category | String | Required, `Technical` |
| topic | String | Required |
| difficulty | String | Required, Easy, Medium or Hard |
| position | Number | Required, 0-based order in the session |

**answers**

| Field | Type | Notes |
| --- | --- | --- |
| sessionId | ObjectId | Reference to sessions |
| questionId | String | Required |
| transcript | String | Empty when skipped |
| status | String | `answered`, `skipped` or `pending`; default `pending` |
| idempotencyKey | String | Indexed, dedupes double submits |

Unique index on `(sessionId, questionId)`: one answer per question per session. The GET answers response also carries `position` from the question order.

**evaluations**

| Field | Type | Notes |
| --- | --- | --- |
| sessionId | ObjectId | Reference to sessions, indexed |
| questionId | String | Required |
| scoreAccuracy, scoreDepth, scoreClarity, scoreRelevance, scoreCommunication | Number | Each 0–10, null when not evaluable |
| overallScore | Number | 0–10, average of the 5 scores rounded to 1 decimal, null when not evaluable |
| feedback | String | 2 lines of simple English, or a stored message when not evaluable |
| confidence | String | `high` or `low`; low when the transcript is under 5 words |

## Provider choices

- **Questions come from a mock provider** (`server/src/providers/questionProvider.js`, 31 questions across 5 topics). This is a stand-in until the real MargdarshakAI question source is connected. Only the adapter file needs to change.
- **Web Speech API works best in Chrome on desktop.** Other browsers may lack speech recognition or speak with a different voice. There is no server-side speech service.
- **Gemini needs a key.** Without `GEMINI_API_KEY` set on the server, evaluation returns a clear 500 error and saves nothing; answers stay pending and can be evaluated later.
- **Evaluation is one Gemini call per answer** with a 30-second timeout and 1 retry. Answers are evaluated 3 at a time; slow or failed calls leave the answer pending with a Retry button.

## Known limitations

- No login, no user accounts, no per-user history.
- Mock questions only — 31 questions, 5 topics, no real MargdarshakAI bank yet. If fewer questions exist than asked for, the session is created with the available ones and the summary warns first.
- Voice depends on the browser: no voice on browsers without Web Speech support.
- No PDF export of the report (the report page has a Print button instead).
- Free-tier hosting: Render sleeps when idle, Atlas M0 has storage limits.
- An already-scored answer is not re-scored unless its transcript is edited; editing deletes the old score, and the per-question Retry only scores pending answers.
