# AI Voice Mock Interview

A voice mock interview app. The agent asks questions aloud, the candidate answers by voice, answers are transcribed and evaluated, and a structured report is generated.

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
