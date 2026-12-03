# AI Voice Mock Interview

A voice mock interview app. The agent asks questions aloud, the candidate answers by voice, answers are transcribed and evaluated, and a structured report is generated.

Demo URL: User to fill after deploy

## Features

- Interview setup: pick topics, difficulty and question count, review a summary, create a session.
- Voice interview: the question is spoken aloud (text-to-speech), the candidate answers by voice (speech-to-text) with a live transcript.
- Typed fallback: if the mic is unavailable, the candidate can type the answer instead.
- Answer controls: Submit, Skip, Repeat Question, End Interview, resume after refresh.
- Draft safety: a half-spoken answer is saved as a draft and survives a page refresh.
- Failure handling: 10-second timeouts, safe retries, idempotent submits (double-click saves one answer), clear error + Retry on every screen.
- Gemini evaluation: each answer is scored on accuracy, depth, clarity, relevance and communication, with an overall score, feedback and a confidence level.
- Structured report: overall score, summary, strengths, areas to improve, one card per question.
- History: past interviews listed latest first with their overall scores, each with its own report.
- Responsive and accessible: works at 360px and 1280px, keyboard-only flow, visible focus, status announced to screen readers.
- Per-answer scores on the Answers page: overall score, 5 criteria and feedback on each answered question's card.
- Score bars and print-friendly report: big overall score with a bar, one bar per criterion, and a print view that shows only the report.
- Honest strengths: only areas averaging 7 or above are listed, otherwise the report says so plainly.
- Question-availability warning: the summary tells you when fewer questions exist than you asked for.
- Demo interview button: one click starts a 3-question React Easy session.
- Real health check: `GET /health` reports the database connection and server uptime.

## Tech stack

| Part | Choice | Why |
| --- | --- | --- |
| Frontend | React + Vite | Component UI with a fast dev server and a small production build. |
| Backend | Node.js + Express | One language across the stack, simple REST APIs, easy to deploy on Render. |
| Database | MongoDB + Mongoose | Sessions and answers are JSON-like documents; flexible schema, simple references by session id. |
| Voice | Web Speech API (browser) | No extra service or key needed for speech; works in Chrome on desktop. |
| Evaluation | Google Gemini (`gemini-2.5-flash`) | Scores free-form answers against a fixed rubric and returns structured JSON. |
| Deploy | Vercel (frontend), Render (backend), MongoDB Atlas (database) | Free tiers, each part deploys from the same repo. |

## Architecture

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

## Setup (local run)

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

## API routes

Base URL is the server root (locally `http://localhost:5000`).

| Method | Path | Purpose | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/health` | Server health check | 200 `{"status":"ok","db":"connected","uptimeSeconds":<number>}` | — |
| GET | `/` | Server running message | 200 text | — |
| GET | `/api/questions/available?topics=React,Node.js&difficulty=Hard` | How many questions match the topics and difficulty | 200 `{available}` | 400 invalid topics or difficulty |
| POST | `/api/sessions` | Create a session (topics, difficulty, count) | 201 `{session, questions}` | 400 invalid topics, difficulty or count |
| GET | `/api/sessions` | List sessions, latest first | 200 `{sessions}` | — |
| GET | `/api/sessions/:id` | Get one session | 200 `{session}` | 404 session not found |
| GET | `/api/sessions/:id/questions` | Get a session's questions in order | 200 `{questions}` | 404 session not found |
| POST | `/api/sessions/:id/answers` | Save an answer (or skip) for one question | 200 `{answer}` | 400 invalid input or question not in session; 404 session not found |
| GET | `/api/sessions/:id/answers` | Get a session's answers in question order | 200 `{answers}` | 404 session not found |
| POST | `/api/sessions/:id/complete` | Mark a session completed | 200 `{session, answeredCount, skippedCount, totalCount}` | 404 session not found |
| POST | `/api/sessions/:id/evaluate` | Evaluate all answered questions with Gemini | 200 `{evaluations, evaluatedCount, pendingCount, skippedCount}` | 500 `GEMINI_API_KEY` not set; 404 session not found |
| GET | `/api/sessions/:id/evaluations` | Get a session's evaluations in question order | 200 `{evaluations}` | 404 session not found |
| GET | `/api/sessions/:id/report` | Get the structured report for a session | 200 `{session, counts, overallScore, summary, strengths, improvementAreas, items, isComplete}` | 404 session not found |

## Browser routes

These are the pages in the browser address bar (client, locally `http://localhost:5173`). They are different from the API routes above — the API runs on the server (`http://localhost:5000`), the pages run in the browser.

| Path | Page | What it shows |
| --- | --- | --- |
| `/` | Setup | Interview setup form + Past Interviews history |
| `/session/:id` | Session Created | The created session with its questions in order |
| `/interview/:id` | Interview | Voice interview for that session (resumes where you left off) |
| `/session/:id/answers` | Answers | All answers for the session, with edit and re-record |
| `/session/:id/complete` | Interview Complete | Counts, evaluation, and links to Answers and Report |
| `/report/:id` | Report | Structured report for that session |

Any other path goes back to `/`. Refreshing any page keeps you on that page — the interview resumes at the first unanswered question.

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

## Provider choices, trade-offs and limitations

- **Questions come from a mock provider** (`server/src/providers/questionProvider.js`, 31 questions across 5 topics). This is a stand-in until the real MargdarshakAI question source is connected. Only the adapter file needs to change.
- **Web Speech API works best in Chrome on desktop.** Other browsers may lack speech recognition or speak with a different voice. There is no server-side speech service.
- **Gemini needs a key.** Without `GEMINI_API_KEY` set on the server, evaluation returns a clear 500 error and saves nothing; answers stay pending and can be evaluated later.
- **No auth.** Anyone with the URL can create sessions and see history. This is a demo assignment build, not a multi-user product.
- **Evaluation is one Gemini call per answer** with a 30-second timeout and 1 retry. Slow or failed calls leave the answer pending with a Retry button.
- **Render free tier sleeps.** The first request after idle can take up to a minute; the client timeout is 10 seconds per request, so a cold start may show the server-unreachable error once — press Retry.

## Testing

See `docs/TESTING.md` for the full manual checklist (happy path, API checks, failure/recovery scenario) and the smoke script (`server/scripts/smoke.js`). Results are filled in by the tester — no results are invented here.

## Demo video

Demo video link: User to fill after recording (script in `docs/DEMO_SCRIPT.md`).

## Known limitations

- No login, no user accounts, no per-user history.
- Mock questions only — 31 questions, 5 topics, no real MargdarshakAI bank yet.
- Voice depends on the browser: no voice on browsers without Web Speech support.
- No PDF export of the report (the report page has a Print button instead).
- Free-tier hosting: Render sleeps when idle, Atlas M0 has storage limits.

## What would be improved with more time

1. Real MargdarshakAI question bank behind the provider adapter, with per-company question sets.
2. Login and per-user history, so one candidate cannot see another candidate's sessions.
3. PDF export of the report and a proper proctoring check (tab-switch detection) for real interviews.

## Day 1 — Foundation + DB + Question Provider

### Kya banaya

Day 1 me sirf foundation banaya hai. Express server, MongoDB + Mongoose ke 4 collections (sessions, session_questions, answers, evaluations), mock question-provider adapter, seed script, health endpoint, aur React + Vite client folder. Koi UI, voice, evaluation ya report aaj nahi banaya.

### Kaise banaya

Server `src/index.js` se start hota hai, `src/db/connection.js` se MongoDB connect karta hai, aur `GET /health` se 200 deta hai. Question source ko ek alag file `src/providers/questionProvider.js` me rakha hai, jisme `getQuestions({ topics, difficulty, count })` hai. Seed script `src/db/seed.js` provider se 5 questions lekar ek demo session aur uske questions DB me daalta hai.

### Kyon aise banaya

Adapter pattern isliye chuna taaki question source badle to sirf ek file badle, baaki code na badle. MargdarshakAI ka real source mile to sirf adapter badlega. MongoDB isliye chuna kyunki session aur answers JSON-like documents hain, schema flexible hai, aur MERN stack me standard hai. Sessions aur answers ko alag collections me rakha kyunki ek session ke many answers hote hain, aur alag rakhne se query aur report banana easy hota hai.

### Interview Q&A

1. Adapter pattern kya hai? Adapter pattern ek interface ke peeche source ko chhupana hai, taaki source badle to baaki code na badle. Yahan question provider adapter hai, isliye mock data se real MargdarshakAI source par jaana sirf ek file ka change hai.
2. MongoDB kyon chuna? MongoDB ek document database hai jo JSON-like documents store karta hai. Session aur answers ka data document shape me natural hai, schema flexible hai, aur Mongoose se validation aur sessionId reference milte hain.
3. Session aur answers alag collections me kyon rakhe? Ek session ke many answers hote hain, ye one-to-many relation hai. Alag collections me rakhne se har answer ko alag se query kar sakte hain, session ke answers ko sessionId se nikal sakte hain, aur report banana easy hota hai.

## Day 2 — Setup + Session APIs + Summary Screen

### Kya banaya

Day 2 me setup screen, summary screen, aur session APIs banaye hain. Candidate topics, difficulty aur question count chun sakta hai, summary dekh sakta hai, session start kar sakta hai, aur session aur uske questions MongoDB me save hote hain. Aaj koi voice, evaluation ya report nahi banaya.

### Kaise banaya

Server me `src/routes/sessions.js` banaya aur `/api/sessions` par mount kiya. POST session banata hai, provider se questions leta hai, aur har question ko position 0 se shuru karke save karta hai. GET se session, uske questions, aur latest-first session list milti hai. Frontend me React state se teen screens hain — setup, summary, aur session created — bina router ke. Confirm karne par session id localStorage me save hoti hai, aur refresh par wahi session wapas load hota hai.

### Kyon aise banaya

REST session lifecycle isliye chuna kyunki session ka state server par saaf rehta hai — create, phir get, phir questions. Server-side validation isliye zaroori hai kyunki frontend validation ko bypass kiya ja sakta hai, isliye galat input par server 400 deta hai aur koi session nahi banta. Summary screen isliye hai taaki user confirm kar sake ki usne sahi topics aur count chune hain, aur galat config se interview shuru na ho. Session model me difficulty me Mixed add karna pada, kyunki Day 1 ka enum sirf Easy, Medium, Hard allow karta tha aur Day 2 ka default Mixed hai.

### Deploy notes

Frontend Vercel par deploy hoga, backend Render par. Frontend ko API ka URL chahiye hoga, backend ko PORT, MONGODB_URI aur CLIENT_URL chahiye honge. Aaj sirf skeleton hai — `client/vercel.json` aur `render.yaml` me sirf env ke naam hain, koi value ya secret nahi hai. Final deploy Day 9 me hoga.

### Interview Q&A

1. REST me session kaise design karte ho? REST me session ek resource hai. POST se session create hota hai, GET by id se session milta hai, aur uske questions alag GET se milte hain. Session ka state created se active aur phir completed hota hai.
2. Validation frontend ya backend par kyon? Dono par, par backend final hai. Frontend validation user ko turant feedback deta hai, par backend validation hi data ko galat input se bachata hai kyunki frontend ko bypass kiya ja sakta hai.
3. Summary screen kyon zaroori hai? Summary screen user ko confirm karne ka mauka deti hai. Galat topics ya count se interview shuru ho jaye to poora session kharab hota hai, isliye confirm karne se pehle saari choices ek jagah dikhani chahiye.

## Day 3 — Voice Core: TTS + STT + States

### Kya banaya

Day 3 me interview screen banayi hai, jisme ek samay par ek question dikhta hai. Agent question ko awaaz me padhta hai, candidate mic se bolkar jawab deta hai, aur uska transcript screen par dikhta hai. Status line hamesha dikhti hai — Ready, Speaking, Listening ya Processing. Aaj answers ko DB me save nahi kiya, aur repeat, skip, end, evaluation ya report bhi nahi banaye.

### Kaise banaya

Interview screen `client/src/components/Interview.jsx` me hai. Question ke liye TTS `window.speechSynthesis` se bolta hai, aur STT `window.SpeechRecognition || window.webkitSpeechRecognition` se sunta hai, language en-IN, interim results on. Speak karne se pehle listening band hoti hai, aur sunne se pehle speaking band hoti hai, isliye TTS aur STT kabhi ek saath nahi chalte. Stop dabane par status thodi der Processing dikhta hai, phir Ready ho jata hai. Mic deny ya unsupported browser par saaf error aur Retry button dikhta hai, aur question ya transcript kabhi clear nahi hota.

### Kyon aise banaya

Web Speech API isliye chuna kyunki ye browser me free hai, koi key ya paid service nahi chahiye, aur latency kam hai. TTS aur STT ko ek saath chalane se mic agent ki awaaz ko hi jawab samajh leta, isliye dono ko hamesha alag rakha. Interim transcript live dikhta hai taaki user ko pata chale mic sun raha hai, aur final transcript hi asli jawab hai jo aage save hoga. Status line isliye hai taaki user ko hamesha pata rahe system abhi bol raha hai, sun raha hai, ya taiyaar hai.

### Interview Q&A

1. Web Speech API kya hai? Web Speech API browser ka built-in voice feature hai. Isse do kaam hote hain — speechSynthesis text ko awaaz me bolta hai, aur SpeechRecognition mic se boli hui awaaz ko text me badalta hai. Ye free hai aur koi key nahi chahiye, par accuracy aur voice browser par depend karte hain.
2. Interim aur final transcript me kya farak hai? Interim transcript wo text hai jo recognition abhi guess kar raha hai, ye bolte hue badalta rehta hai. Final transcript wo text hai jo recognition ne pakka kar liya hai, ye badalta nahi. Sirf final transcript ko hi jawab ke roop me save karna chahiye.
3. TTS aur STT ek saath kyon nahi chala sakte? Agar agent bol raha ho aur mic bhi on ho, to mic agent ki awaaz ko candidate ka jawab samajh lega. Isliye ek shuru karne se pehle dusre ko band karna zaroori hai, taaki transcript me sirf candidate ki awaaz aaye.

## Day 4 — Answer Capture: Submit / Skip / End + Resume

### Kya banaya

Day 4 me har jawab turant MongoDB me save hota hai. Submit Answer se transcript save hota hai, Skip se skipped mark hota hai, Repeat Question se question dobara bola jata hai, aur End Interview se session complete hota hai aur counts dikhte hain. Refresh karne par candidate pehle unanswered question par wapas aata hai, purane answers ke saath. CORS ko bhi fix kiya — ab 5173, 5174 aur 5175 teeno allow hain.

### Kaise banaya

Server me teen naye routes hain — POST /api/sessions/:id/answers, GET /api/sessions/:id/answers aur POST /api/sessions/:id/complete. Answer save karte waqt sessionId + questionId par unique index lagaya hai, isliye double-click par bhi ek hi answer banta hai, purana update hota hai. Interview screen khulte hi questions aur answers dono ek saath load hote hain, har question answered, skipped ya pending mark hota hai, aur shuruaat pehle pending question se hoti hai. Draft transcript alag rakha hai, isliye aage-peeche jaane par jawab kho nahi jata.

### Kyon aise banaya

Save-on-submit isliye chuna kyunki network ya browser band hone par bhi progress na khoye — har jawab turant DB me jata hai. Unique index isliye zaroori hai kyunki frontend par button disable karna hi kaafi nahi hai, double-click ya network retry se duplicate ban sakta hai, aur DB level par rok hi pakka hai. Resume server se isliye banaya kyunki localStorage me sirf session id hai, answers ka sach server par hai — refresh par server se load karne se hamesha sahi state milti hai.

### Interview Q&A

1. Duplicate answer kaise rokte ho? Duplicate ko do jagah rokte hain. Frontend par Submit dabate hi button disable ho jata hai, aur backend par sessionId + questionId par unique index hai, isliye dobara save karne par purana answer update hota hai, naya nahi banta.
2. Refresh par resume kaise kaam karta hai? Refresh par localStorage se sirf session id milti hai. Us id se server se questions aur answers dono load hote hain, har question answered, skipped ya pending mark hota hai, aur interview pehle pending question se shuru hota hai.
3. Save-on-submit kyon, end par ek saath kyon nahi? Agar saare answers end par save hote to beech me browser band hone ya network fail hone par poora interview kho jata. Har jawab turant save karne se progress hamesha safe rehti hai.

## Day 5 — Evaluation Engine: Gemini Scores + Feedback

### Kya banaya

Day 5 me har save kiye gaye jawab ki evaluation hoti hai. Complete screen par Evaluate Answers dabane se Gemini har answered jawab ko 5 criteria par 0-10 score deta hai — accuracy, depth, clarity, relevance, communication — overall average aur 2-line feedback ke saath. Skipped ya khali jawab ko score nahi milta, sirf "Cannot evaluate reliably" message milta hai. Agar Gemini fail ho jaye to evaluation pending save hoti hai, app crash nahi karta. Note: evaluate karne se pehle server ke .env file me GEMINI_API_KEY set karna zaroori hai — bina key ke evaluation clear error degi.

### Kaise banaya

Server me ek evaluation service hai jo Gemini model gemini-2.5-flash ko fixed rubric ke saath call karta hai, temperature 0.2 par taaki scoring consistent rahe. Har call 30 second ka timeout aur sirf 1 retry rakhta hai. POST /api/sessions/:id/evaluate saare answered jawab evaluate karta hai aur GET /api/sessions/:id/evaluations unhe question order me deta hai. Dobara evaluate karne par purani evaluation wapas milti hai, duplicate nahi banta. API key sirf server ke .env me hai, GEMINI_API_KEY naam se.

### Kyon aise banaya

Fixed rubric aur low temperature isliye chuna kyunki bina rubric ke Gemini ka score har baar alag aata, aur candidate ko fair comparison chahiye. Skipped jawab ko score isliye nahi milta kyunki khali jawab par number dena jhootha score hota — "cannot evaluate" kehna zyada imaandaar hai. Key server side isliye rakhi kyunki frontend me key hoti to koi bhi use dekh aur chura sakta tha, aur server se call karne par key kabhi browser tak nahi pahunchti.

### Interview Q&A

1. Evaluation kaise kaam karti hai? Evaluation ek service hai jo candidate ke jawab ko Gemini ko bhejti hai. Gemini use fixed rubric par 5 criteria me score karta hai, overall average nikalta hai, aur 2-line feedback deta hai — kya achha tha aur kya kami thi.
2. Temperature low kyon rakha hai? Temperature batata hai model kitna random jawab de. Low temperature par model zyada consistent aur predictable score deta hai, isliye same jawab par har baar lagbhag wahi score aata hai.
3. API key frontend me kyon nahi rakhte? Frontend ka code browser me sabko dikhta hai. Agar key wahan hoti to koi bhi use copy karke apne liye use kar sakta tha. Server side key kabhi browser tak nahi pahunchti, isliye wahi safe jagah hai.

## Day 6 — Structured Report + History

### Kya banaya

Day 6 me har session ki poori report khulti hai — overall score, summary, strengths, improvement areas aur har question ka card, transcript aur scores ke saath. Past Interviews section me purane sessions latest first dikhte hain, aur har row se uski report khulti hai. Refresh ke baad bhi history aur report kaam karte hain, kyunki data server se aata hai.

### Kaise banaya

Server par ek report route hai jo Session, questions, answers aur evaluations ko jodkar ek hi response banata hai. Overall score sirf evaluated jawabon ka average hai, strengths aur improvement areas criteria ke real averages se nikalte hain. Client me ek Report page hai jo ye data dikhata hai, aur setup screen par Past Interviews list hai jo GET /api/sessions se aati hai.

### Kyon aise banaya

Report server par assemble isliye ki kyunki wahi single source of truth hai — frontend par score jodne se alag-alag jagah alag number dikh sakta tha. Overall score me skipped aur pending jawab isliye nahi gine kyunki unka koi score hai hi nahi, unhe ginna average ko galat karta. Strengths aur improvements real averages se isliye banaye kyunki generic tareef ya salah candidate ki asli kamzori nahi batati.

### Interview Q&A

1. Report kaise banti hai? Report ek server route banata hai jo session, questions, answers aur evaluations ko ek saath jodta hai. Overall score evaluated jawabon ka average hota hai, aur strengths aur improvement areas criteria ke real averages se nikalte hain.
2. Overall score me skipped jawab kyon nahi ginte? Skipped jawab ka koi score hota hi nahi. Agar use zero maan kar average me gin lete to overall score galat kam ho jata. Isliye average sirf un jawabon ka nikalta hai jinka score hai.
3. Refresh ke baad history kaise rehti hai? History localStorage se nahi, server se aati hai. GET /api/sessions saare sessions latest first deta hai, isliye refresh ke baad bhi poori list wapas mil jati hai.

## Day 7 — Reliability: Timeouts, Retries, Drafts, Typed Fallback

### Kya banaya

Day 7 me har API call ek central helper se jati hai jisme 10 second timeout aur safe retry hai. Answer submit karte waqt idempotency key banti hai, isliye double-click par bhi ek hi answer save hota hai. Aadha bola jawab draft ke roop me localStorage me save hota hai aur refresh ke baad wapas milta hai. Mic na chale to "Type instead" se jawab type karke submit kar sakte hain. Har screen par loading, empty aur error states saaf dikhte hain.

### Kaise banaya

Client me ek apiFetch helper hai jo AbortController se 10 second timeout lagata hai. GET requests ek baar retry hoti hain, POST sirf tab retry hoti hai jab uske paas idempotency key ho — wahi key dobara bhejkar server purana answer wapas deta hai, duplicate nahi banata. Answer model me idempotencyKey field add kiya hai. Draft session id + question id ki key se localStorage me save hota hai, submit ya skip par clear ho jata hai.

### Kyon aise banaya

Timeout isliye zaroori hai kyunki bina timeout ke band server par app hamesha atak jata hai — user ko pata hi nahi chalta kya hua. GET retry safe hai kyunki GET kuch badalta nahi, par POST retry bina key ke duplicate bana sakta hai, isliye POST ke liye key zaroori hai. Draft localStorage me isliye hai kyunki refresh ya crash par bhi candidate ka aadha jawab na khoye — yehi reliability ka matlab hai.

### Interview Q&A

1. Idempotency key kya hoti hai? Idempotency key ek unique id hai jo har submit ke saath server ko bheji jati hai. Agar wahi key dobara aaye to server samajh jata hai ye wahi request hai aur purana answer wapas de deta hai, naya nahi banata — isse double-click par bhi duplicate nahi banta.
2. Timeout kyon lagate hain? Timeout ek limit hai — agar server 10 second me jawab na de to request band karke error dikhaya jata hai. Bina timeout ke app hamesha loading par atak sakta hai aur user ko pata nahi chalta ki server band hai.
3. Draft kyon save karte hain? Draft candidate ka aadha likha ya bola jawab hai. Agar beech me page refresh ho ya mic band ho jaye to draft se wahi jawab wapas mil jata hai, aur candidate ko dobara bolna nahi padta.

## Day 8 — Responsive + Accessible Polish

### Kya banaya

Day 8 me sirf dikhawa aur istemal sudhara — koi naya feature nahi, koi API change nahi. Har screen 360px phone se 1280px desktop tak bina cut text, overlap ya horizontal scroll ke chalti hai. Mic button kam se kam 48px ka hai aur Listening par halka pulse dikhata hai. Har input par real label hai, har button par saaf text hai, focus har jagah dikhta hai, aur status line aria-live se screen reader ko sunai deti hai. Saare 20 slop indicators se bacha gaya — plain white background, system font, 6px corners, ek dark blue-grey button colour, koi gradient nahi, koi fake number nahi.

### Kaise banaya

index.css dobara likha: system font stack, white background, light grey sections (report cards aur history rows), 6px corners har jagah, dark blue-grey primary button, focus-visible par 3px outline, mic button par 48px minimum aur sirf Listening par pulse animation. Interview screen par status line ko aria-live="polite" diya, Saved tag ko green text diya, session id ko monospace diya (sirf id ke liye). Report ke question cards desktop par do column me aate hain, mobile par ek column me.

### Kyon aise banaya

Responsive isliye zaroori hai kyunki candidate phone se bhi interview de sakta hai — 360px par kata hua text ya chhota mic button uska jawab bigaad dega. Accessibility isliye kyunki keyboard se chalana aur screen reader par sunna har user ka haq hai, feature nahi. Slop items isliye hataye kyunki gradient, cream background aur fake stat cards app ko AI-generated jaisa dikhate hain — real app real numbers aur saaf design se pehchana jata hai.

### Interview Q&A

1. aria-live kya hota hai? aria-live ek HTML attribute hai jo screen reader ko batata hai ki is jagah ka text badalte hi use padhna hai. Status line par aria-live="polite" lagane se blind user ko Ready, Speaking ya Listening ka badlav turant sunai deta hai, bina page dobara padhe.
2. Focus visible kyon zaroori hai? Focus visible ka matlab hai keyboard se Tab dabane par pata chale kaunsa button ya input select hai. Bina outline ke keyboard user andhere me chal raha hota hai — wo nahi jaanta Enter dabane par kya hoga.
3. Responsive design kya hai? Responsive design ka matlab hai layout screen ki chaudai ke hisab se badal jaye — phone par ek column, desktop par do column — bina text kate ya scroll aaye. Ek hi code har screen size par sahi dikhe, iske liye CSS media queries use hoti hain.

## Day 8 Fix — Platform Layout Redesign

### Kya badla

Upar dark navy header (MargdarshakAI + session info) har screen par dikhta hai. Setup ek saaf card me hai, primary button card ke neeche right side par. Interview screen desktop par do cards me hai — left question card, right transcript card — mobile par stacked. Neeche sticky action bar sirf interview screen par hai: left Repeat Question, centre bada mic button, right Submit Answer, uske paas Skip aur alag End Interview. Report ke har section ka apna white card hai, light grey page par. Logic, API, scoring — kuch nahi badla.

### Kaise banaya

Naya Header component banaya jo har screen par same header dikhata hai. index.css me platform layout likha: 1100px content, white cards, light grey page, 6px corners, dark primary colour, outline/secondary/text button ke alag styles. Mic button ab action bar me hai aur Start/Stop ek hi button se toggle hota hai. Question card me meta line (Question X of N, topic, difficulty) aur semibold question text hai.

### Kyon aise banaya

Pehle saare buttons ek jagah pile the — user ko samajh nahi aata tha kaunsa button kab dabana hai. Alag positions par primary, secondary aur destructive actions rakhne se har button ka kaam saaf dikhta hai — yehi real platform ka pattern hai. Header har screen par isliye hai kyunki user ko hamesha pata rahe wo kis session me hai aur kis question par hai.

### Interview Q&A

1. Sticky action bar kya hoti hai? Sticky action bar ek bar hai jo screen ke neeche chipki rehti hai — page scroll karo to bhi wahi rehti hai. Isse Submit aur mic button hamesha haath ke paas rehte hain, user ko upar scroll nahi karna padta.
2. Visual hierarchy kya hoti hai? Visual hierarchy ka matlab hai sabse zaroori cheez sabse pehle dikhe — primary button dark aur bada, secondary outline me, text button halka. Isse user bina soche sahi button pehchan leta hai.
3. Card layout kyon use karte hain? Card layout me har section ek alag dabbe me hota hai — question alag, transcript alag, report ka har hissa alag. Isse page scan karna aasan hota hai aur har cheez ki jagah saaf rehti hai.

## Routes — Client-Side Routing

### Kya badla

Ab har screen ka apna URL hai: `/` setup, `/session/:id` session created, `/interview/:id` interview, `/session/:id/answers` answers, `/session/:id/complete` interview complete, `/report/:id` report. Har step par address bar badalta hai, browser ka Back/Forward kaam karta hai, aur kisi bhi page ko refresh karo to wahi page khulta hai — interview wahi se resume hota hai jahan chhoda tha. Galat URL likho to app setup page par wapas le jata hai. Header me MargdarshakAI par click karo to setup page khulta hai. Server API, evaluation, report logic — kuch nahi badla.

### Kaise banaya

react-router-dom (v7) add kiya — React ka standard routing library. App.jsx ab sirf router shell hai: BrowserRouter ke andar 6 Routes. Setup aur Session alag page components hain (`client/src/pages/`), Interview aur Report ab URL se session id lete hain (`useParams`) aur khud server se session load karte hain — isiliye direct link ya refresh bhi kaam karta hai. Navigation `navigate()` se hoti hai, Back button report se wahi jagah wapas le jata hai jahan se aaye the (`location.state`). Vercel par refresh kaam kare, isliye `vercel.json` me SPA fallback rewrite add kiya — har path `index.html` par jata hai.

### Kyon aise banaya

Pehle app ek hi page tha — React state se screen badalta tha, URL hamesha `localhost:5173` rehta tha. Isse user link share nahi kar sakta tha, refresh par wapas setup par aa jata tha, aur reviewer ko samajh nahi aata tha kaunsa step kahan hai. Proper routes se har screen ka apna pata hai — real platform jaisa behaviour, aur demo me har step dikhana aasan hai.

### Interview Q&A

1. Client-side routing kya hoti hai? Client-side routing ka matlab hai page badle par browser server se naya page maange bina URL badal de — React hi naya screen dikha deta hai. Isse app tez lagta hai aur har screen ka apna URL hota hai, jaise kisi real website me.
2. SPA fallback kya hota hai? SPA fallback ka matlab hai server har URL par wahi ek `index.html` bhej de — phir React URL padh kar sahi page dikhata hai. Iske bina refresh par `/report/123` mangne par server 404 de deta, kyunki wo file disk par nahi hai.
3. Deep link kya hota hai? Deep link wo URL hai jo seedha app ke andar kisi page par le jaye — jaise `/report/abc123` kholo to seedha us session ki report khule, setup se shuru kiye bina. Yehi isliye kaam karta hai kyunki har page khud server se apna data load karta hai.

## Pages Upgrade

Har screen ab apna page hai: Home (`/`) setup + history, Session (`/session/:id`) questions preview + Start/Resume/View Answers, Interview (`/interview/:id`) voice interview, Answers (`/session/:id/answers`) har jawab ka card — edit, re-record, skip wale ko Answer now — aur Evaluate sirf tab jab kam se kam ek jawab ho, Complete (`/session/:id/complete`) counts + mini-scores + View Answers/Report, Report (`/report/:id`) poori report. Interview ka Complete screen ab alag page hai — Interview End wahi redirect karta hai. Koi API, scoring ya evaluation logic nahi badla; sirf pages aur navigation badle hain.

## Phase 1 — Pre-Submit Polish

Duplicate buttons removed: one Evaluate button on the Answers and Complete pages, one Start/Resume button on the Session page, and one Repeat Question button in the interview action bar. The Answers page now shows each answered question's overall score, 5 criteria and feedback on its own card. The report shows a big overall score with a score bar, one bar per criterion, and a print view that hides the header and buttons so only the report prints. Strengths only list criteria averaging 7 or above, and the report says plainly when no area reaches 7. The summary warns when fewer questions exist than asked for, and a demo button starts a 3-question React Easy interview in one click. The health endpoint now reports the real database connection and server uptime. No scoring, evaluation or speech logic changed.
