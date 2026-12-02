# Testing — AI Voice Mock Interview

Run everything on your own laptop with the server and client running locally. Do not invent results: write the real output and PASS/FAIL in the results table at the end.

## Prerequisites

- MongoDB running on `mongodb://localhost:27017` (local install, already used since Day 1).
- Server running: `cd server && npm start` — expect `Server running on port 5000`.
- Client running: `cd client && npm run dev` — open the URL it prints (usually `http://localhost:5173`).
- Chrome on desktop for voice (Web Speech API works best there). Mic permission allowed when asked.

## Smoke script (API only, no browser, no Gemini call)

```bash
cd server
node scripts/smoke.js
```

Expected output:

```text
PASS health — status 200
PASS create session — status 201
PASS fetch questions — status 200, questions 2
All smoke checks passed
```

The script creates one demo session in the database (React, Easy, 2 questions). It does not call Gemini and does not need a browser. If the server is not running, every check prints FAIL with the connection error.

## API checks (exact commands)

Run these from any terminal with the server on port 5000. Replace `<session-id>` with a real session id from the create call.

```bash
curl http://localhost:5000/health
curl -X POST http://localhost:5000/api/sessions -H "Content-Type: application/json" -d "{\"topics\":[\"React\"],\"difficulty\":\"Easy\",\"count\":2}"
curl http://localhost:5000/api/sessions/<session-id>/questions
curl -X POST http://localhost:5000/api/sessions/<session-id>/answers -H "Content-Type: application/json" -d "{\"questionId\":\"react-1\",\"transcript\":\"React is a JavaScript library for building user interfaces.\",\"status\":\"answered\"}"
curl http://localhost:5000/api/sessions/<session-id>/answers
curl -X POST http://localhost:5000/api/sessions/<session-id>/complete
curl -X POST http://localhost:5000/api/sessions/<session-id>/evaluate
curl http://localhost:5000/api/sessions/<session-id>/report
```

Expected status codes: health 200, POST session 201, GET questions 200, POST answers 200, GET answers 200, POST complete 200, POST evaluate 200, GET report 200. Invalid input (for example an unknown topic or count 0) returns 400 and creates no session.

## Happy-path checklist (browser)

| # | Step | What to click / do | Expected result | Result (User to fill) |
| --- | --- | --- | --- | --- |
| 1 | Setup | Open the app, tick React, pick Easy, count 2, press Start | Summary screen shows React, Easy, 2 questions | User to fill |
| 2 | Confirm | Press Confirm Start | Session Created screen shows session id, topics, difficulty, 2 questions in order | User to fill |
| 3 | Start interview | Press Start Interview | Interview screen shows Question 1 of 2, question text, status Ready | User to fill |
| 4 | Speak question | Press Repeat Question | Question is spoken aloud, status shows Speaking then Ready | User to fill |
| 5 | Answer by voice | Press Start Listening, speak an answer, press Stop Listening | Transcript appears under Your answer (transcript) | User to fill |
| 6 | Submit | Press Submit Answer | Button shows Saved, next question appears | User to fill |
| 7 | Skip | On the next question press Skip | Question is marked Skipped, interview moves on or completes | User to fill |
| 8 | End | Press End Interview, confirm Yes, end interview | Interview Complete screen shows Answered, Skipped and Total counts | User to fill |
| 9 | Evaluate | Press Evaluate Answers | Scores appear per question (5 criteria + overall + feedback + confidence) | User to fill |
| 10 | Report | Press View Report | Report shows overall score, summary, strengths, improvements, one card per question | User to fill |
| 11 | History | Go back to setup, look at Past Interviews | The session is listed latest first with its overall score and a View Report button | User to fill |
| 12 | Refresh | Refresh the page on the setup screen | Past Interviews still lists the session, report still opens | User to fill |

## Failure / recovery scenario (Day 7, server off mid-interview)

| # | Step | What to click / do | Expected result | Result (User to fill) |
| --- | --- | --- | --- | --- |
| 1 | Start an interview | Create a session and start the interview, speak half an answer | Transcript draft is visible | User to fill |
| 2 | Stop the server | In the server terminal press Ctrl+C | Nothing changes yet — the app only learns the server is down on the next request | User to fill |
| 3 | Submit | Press Submit Answer | Clear error appears: "Server could not be reached. Check that the server is running, then press Retry." Question and transcript draft stay visible. Session is NOT marked completed. | User to fill |
| 4 | Restart the server | Run `cd server && npm start` again | Server prints "Server running on port 5000" | User to fill |
| 5 | Retry | Press Submit Answer again | The same answer saves, interview moves to the next question | User to fill |

## Results table

| Date (User to fill) | Check | Real output (User to fill) | PASS/FAIL (User to fill) |
| --- | --- | --- | --- |
| User to fill | Smoke script | User to fill | User to fill |
| User to fill | API checks (health to report) | User to fill | User to fill |
| User to fill | Happy path steps 1–12 | User to fill | User to fill |
| User to fill | Failure / recovery scenario | User to fill | User to fill |
