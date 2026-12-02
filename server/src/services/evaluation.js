const { GoogleGenerativeAI } = require('@google/generative-ai');
const TIMEOUT_MS = 30000;
function buildPrompt({ questionText, topic, difficulty, transcript }) {
  return [
    'You are an interviewer evaluating one candidate answer from a mock technical interview.',
    'Score each criterion from 0 to 10. 0 means the answer is missing or completely wrong, 5 means partly correct with basic coverage, 10 means complete, correct and clearly explained.',
    'Criteria: technical accuracy, depth, clarity, relevance, communication.',
    'Topic: ' + topic,
    'Difficulty: ' + difficulty,
    'Question: ' + questionText,
    'Candidate answer: ' + transcript,
    'Return JSON only, no other text, with this exact shape: {"scoreAccuracy": 0, "scoreDepth": 0, "scoreClarity": 0, "scoreRelevance": 0, "scoreCommunication": 0, "feedback": "Line one: what was good. Line two: what was missing.", "confidence": "high"}',
    'feedback must be exactly 2 lines in simple English: line one says what was good, line two says what was missing.',
    'confidence is "high" when the answer is clear enough to judge, "low" when it is too short or vague to judge reliably.'
  ].join('\n');
}
function parseJson(text) {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
  return JSON.parse(cleaned);
}
function cleanScore(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return 0;
  }
  return Math.max(0, Math.min(10, Math.round(number)));
}
function callWithTimeout(promise) {
  let timer = null;
  const timeout = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('Gemini request timed out after 30 seconds.')), TIMEOUT_MS);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) {
      clearTimeout(timer);
    }
  });
}
async function evaluateAnswer({ questionText, topic, difficulty, transcript }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set. Set it in the server .env file and restart the server.');
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
  });
  const prompt = buildPrompt({ questionText, topic, difficulty, transcript });
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const result = await callWithTimeout(model.generateContent(prompt));
      const parsed = parseJson(result.response.text());
      const scoreAccuracy = cleanScore(parsed.scoreAccuracy);
      const scoreDepth = cleanScore(parsed.scoreDepth);
      const scoreClarity = cleanScore(parsed.scoreClarity);
      const scoreRelevance = cleanScore(parsed.scoreRelevance);
      const scoreCommunication = cleanScore(parsed.scoreCommunication);
      const overallScore = Math.round(((scoreAccuracy + scoreDepth + scoreClarity + scoreRelevance + scoreCommunication) / 5) * 10) / 10;
      const wordCount = transcript.trim().split(/\s+/).filter(Boolean).length;
      const confidence = wordCount < 5 ? 'low' : (parsed.confidence === 'high' ? 'high' : 'low');
      return {
        scoreAccuracy,
        scoreDepth,
        scoreClarity,
        scoreRelevance,
        scoreCommunication,
        overallScore,
        feedback: typeof parsed.feedback === 'string' ? parsed.feedback : '',
        confidence
      };
    } catch (err) {
      lastError = err;
    }
  }
  throw new Error('Evaluation failed after retry. ' + (lastError ? lastError.message : 'Unknown error.'));
}
module.exports = { evaluateAnswer };
