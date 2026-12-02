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
