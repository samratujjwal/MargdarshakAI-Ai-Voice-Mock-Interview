const express = require('express');
const mongoose = require('mongoose');
const Session = require('../models/Session');
const SessionQuestion = require('../models/SessionQuestion');
const Answer = require('../models/Answer');
const Evaluation = require('../models/Evaluation');
const { evaluateAnswer } = require('../services/evaluation');
const { getQuestions } = require('../providers/questionProvider');
const router = express.Router();
const ALLOWED_TOPICS = ['React', 'Node.js', 'DSA', 'System Design', 'SQL'];
const ALLOWED_DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Mixed'];
router.post('/', async (req, res) => {
  const body = req.body || {};
  const topics = body.topics;
  const difficulty = body.difficulty === undefined ? 'Mixed' : body.difficulty;
  const count = body.count === undefined ? 5 : body.count;
  if (!Array.isArray(topics) || topics.length === 0) {
    return res.status(400).json({ error: 'Topics must be a non-empty array.' });
  }
  if (!topics.every((topic) => ALLOWED_TOPICS.includes(topic))) {
    return res.status(400).json({ error: 'Each topic must be one of React, Node.js, DSA, System Design, SQL.' });
  }
  if (!ALLOWED_DIFFICULTIES.includes(difficulty)) {
    return res.status(400).json({ error: 'Difficulty must be one of Easy, Medium, Hard, Mixed.' });
  }
  if (!Number.isInteger(count) || count < 1 || count > 10) {
    return res.status(400).json({ error: 'Count must be an integer between 1 and 10.' });
  }
  try {
    const questions = getQuestions({ topics, difficulty, count });
    const session = await Session.create({ topics, difficulty, questionCount: questions.length, status: 'created' });
    const docs = questions.map((question, index) => ({
      sessionId: session._id,
      questionId: question.id,
      questionText: question.text,
      category: question.category,
      topic: question.topic,
      difficulty: question.difficulty,
      position: index
    }));
    const savedQuestions = await SessionQuestion.insertMany(docs);
    return res.status(201).json({ session, questions: savedQuestions });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create session.' });
  }
});
router.get('/', async (req, res) => {
  try {
    const sessions = await Session.find().sort({ createdAt: -1 });
    const sessionIds = sessions.map((item) => item._id);
    const answers = await Answer.find({ sessionId: { $in: sessionIds } });
    const evaluations = await Evaluation.find({ sessionId: { $in: sessionIds } });
    const answeredBySession = {};
    const skippedBySession = {};
    answers.forEach((item) => {
      const key = String(item.sessionId);
      if (item.status === 'answered') {
        answeredBySession[key] = (answeredBySession[key] || 0) + 1;
      }
      if (item.status === 'skipped') {
        skippedBySession[key] = (skippedBySession[key] || 0) + 1;
      }
    });
    const scoredBySession = {};
    evaluations.forEach((item) => {
      if (item.overallScore === null || item.overallScore === undefined) {
        return;
      }
      const key = String(item.sessionId);
      if (!scoredBySession[key]) {
        scoredBySession[key] = { sum: 0, count: 0 };
      }
      scoredBySession[key].sum += item.overallScore;
      scoredBySession[key].count += 1;
    });
    const withScores = sessions.map((item) => {
      const key = String(item._id);
      const scored = scoredBySession[key];
      return {
        ...item.toObject(),
        overallScore: scored ? Math.round((scored.sum / scored.count) * 10) / 10 : null,
        answeredCount: answeredBySession[key] || 0,
        skippedCount: skippedBySession[key] || 0
      };
    });
    return res.status(200).json({ sessions: withScores });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to list sessions.' });
  }
});
router.delete('/:id', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    await SessionQuestion.deleteMany({ sessionId: session._id });
    await Answer.deleteMany({ sessionId: session._id });
    await Evaluation.deleteMany({ sessionId: session._id });
    await Session.deleteOne({ _id: session._id });
    return res.status(200).json({ deleted: true });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete session.' });
  }
});
router.get('/:id', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    return res.status(200).json({ session });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get session.' });
  }
});
router.get('/:id/questions', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    const questions = await SessionQuestion.find({ sessionId: session._id }).sort({ position: 1 });
    return res.status(200).json({ questions });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get session questions.' });
  }
});
router.post('/:id/answers', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  const body = req.body || {};
  const questionId = body.questionId;
  const transcript = body.transcript === undefined ? '' : body.transcript;
  const answerStatus = body.status;
  if (answerStatus !== 'answered' && answerStatus !== 'skipped') {
    return res.status(400).json({ error: 'Status must be answered or skipped.' });
  }
  if (answerStatus === 'answered' && (typeof transcript !== 'string' || transcript.trim() === '')) {
    return res.status(400).json({ error: 'Transcript must be a non-empty string for an answered question.' });
  }
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    const sessionQuestion = await SessionQuestion.findOne({ sessionId: session._id, questionId });
    if (!sessionQuestion) {
      return res.status(400).json({ error: 'Question does not belong to this session.' });
    }
    const idempotencyKey = req.header('x-idempotency-key') || null;
    if (idempotencyKey) {
      const existing = await Answer.findOne({ sessionId: session._id, questionId, idempotencyKey });
      if (existing) {
        return res.status(200).json({ answer: existing });
      }
    }
    const update = { transcript: answerStatus === 'skipped' ? '' : transcript.trim(), status: answerStatus };
    if (idempotencyKey) {
      update.idempotencyKey = idempotencyKey;
    }
    const existingAnswer = await Answer.findOne({ sessionId: session._id, questionId });
    if (existingAnswer && (existingAnswer.transcript !== update.transcript || existingAnswer.status !== answerStatus)) {
      await Evaluation.deleteOne({ sessionId: session._id, questionId });
    }
    const savedAnswer = await Answer.findOneAndUpdate(
      { sessionId: session._id, questionId },
      update,
      { upsert: true, new: true, runValidators: true }
    );
    return res.status(200).json({ answer: savedAnswer });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to save answer.' });
  }
});
router.get('/:id/answers', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    const questions = await SessionQuestion.find({ sessionId: session._id }).sort({ position: 1 });
    const answers = await Answer.find({ sessionId: session._id });
    const positionByQuestion = {};
    questions.forEach((item) => {
      positionByQuestion[item.questionId] = item.position;
    });
    const ordered = answers
      .map((item) => ({ answer: item, position: positionByQuestion[item.questionId] === undefined ? 9999 : positionByQuestion[item.questionId] }))
      .sort((a, b) => a.position - b.position)
      .map((item) => ({ _id: item.answer._id, sessionId: item.answer.sessionId, questionId: item.answer.questionId, transcript: item.answer.transcript, status: item.answer.status, position: item.position, createdAt: item.answer.createdAt, updatedAt: item.answer.updatedAt }));
    return res.status(200).json({ answers: ordered });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get session answers.' });
  }
});
router.post('/:id/complete', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    if (session.status !== 'completed') {
      session.status = 'completed';
      await session.save();
    }
    const answeredCount = await Answer.countDocuments({ sessionId: session._id, status: 'answered' });
    const skippedCount = await Answer.countDocuments({ sessionId: session._id, status: 'skipped' });
    const totalCount = await SessionQuestion.countDocuments({ sessionId: session._id });
    return res.status(200).json({ session, answeredCount, skippedCount, totalCount });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to complete session.' });
  }
});
router.post('/:id/evaluate', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not set. Set it in the server .env file and restart the server.' });
  }
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    const questions = await SessionQuestion.find({ sessionId: session._id }).sort({ position: 1 });
    const answers = await Answer.find({ sessionId: session._id });
    const positionByQuestion = {};
    questions.forEach((item) => {
      positionByQuestion[item.questionId] = item.position;
    });
    const orderedAnswers = answers
      .map((item) => ({ answer: item, position: positionByQuestion[item.questionId] === undefined ? 9999 : positionByQuestion[item.questionId] }))
      .sort((a, b) => a.position - b.position)
      .map((item) => item.answer);
    let evaluatedCount = 0;
    let pendingCount = 0;
    let skippedCount = 0;
    const evaluations = [];
    let nextIndex = 0;
    async function evaluateOneAnswer() {
      while (nextIndex < orderedAnswers.length) {
        const currentIndex = nextIndex;
        nextIndex += 1;
        const answer = orderedAnswers[currentIndex];
        const existing = await Evaluation.findOne({ sessionId: session._id, questionId: answer.questionId });
        if (existing && existing.overallScore !== null && existing.overallScore !== undefined) {
          evaluations.push(existing);
          evaluatedCount += 1;
          continue;
        }
        if (existing && existing.feedback === 'Cannot evaluate reliably — answer was skipped or empty.') {
          evaluations.push(existing);
          skippedCount += 1;
          continue;
        }
        if (existing) {
          await Evaluation.deleteOne({ _id: existing._id });
        }
        if (answer.status === 'skipped' || !answer.transcript || answer.transcript.trim() === '') {
          const saved = await Evaluation.create({
            sessionId: session._id,
            questionId: answer.questionId,
            scoreAccuracy: null,
            scoreDepth: null,
            scoreClarity: null,
            scoreRelevance: null,
            scoreCommunication: null,
            overallScore: null,
            feedback: 'Cannot evaluate reliably — answer was skipped or empty.',
            confidence: 'low'
          });
          evaluations.push(saved);
          skippedCount += 1;
          continue;
        }
        const sessionQuestion = questions.find((item) => item.questionId === answer.questionId);
        try {
          const result = await evaluateAnswer({
            questionText: sessionQuestion ? sessionQuestion.questionText : '',
            topic: sessionQuestion ? sessionQuestion.topic : '',
            difficulty: sessionQuestion ? sessionQuestion.difficulty : '',
            transcript: answer.transcript
          });
          const saved = await Evaluation.create({
            sessionId: session._id,
            questionId: answer.questionId,
            scoreAccuracy: result.scoreAccuracy,
            scoreDepth: result.scoreDepth,
            scoreClarity: result.scoreClarity,
            scoreRelevance: result.scoreRelevance,
            scoreCommunication: result.scoreCommunication,
            overallScore: result.overallScore,
            feedback: result.feedback,
            confidence: result.confidence
          });
          evaluations.push(saved);
          evaluatedCount += 1;
        } catch (err) {
          const saved = await Evaluation.create({
            sessionId: session._id,
            questionId: answer.questionId,
            scoreAccuracy: null,
            scoreDepth: null,
            scoreClarity: null,
            scoreRelevance: null,
            scoreCommunication: null,
            overallScore: null,
            feedback: 'Evaluation pending — AI service failed, please retry.',
            confidence: 'low'
          });
          evaluations.push(saved);
          pendingCount += 1;
        }
      }
    }
    await Promise.all([evaluateOneAnswer(), evaluateOneAnswer(), evaluateOneAnswer()]);
    evaluations.sort((a, b) => {
      const pa = positionByQuestion[a.questionId] === undefined ? 9999 : positionByQuestion[a.questionId];
      const pb = positionByQuestion[b.questionId] === undefined ? 9999 : positionByQuestion[b.questionId];
      return pa - pb;
    });
    return res.status(200).json({ evaluations, evaluatedCount, pendingCount, skippedCount });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to evaluate session.' });
  }
});
router.post('/:id/evaluations/retry', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not set. Set it in the server .env file and restart the server.' });
  }
  const body = req.body || {};
  const questionId = body.questionId;
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    const sessionQuestion = await SessionQuestion.findOne({ sessionId: session._id, questionId });
    if (!sessionQuestion) {
      return res.status(400).json({ error: 'Question does not belong to this session.' });
    }
    const answer = await Answer.findOne({ sessionId: session._id, questionId });
    if (!answer || answer.status !== 'answered' || !answer.transcript || answer.transcript.trim() === '') {
      return res.status(400).json({ error: 'Answer must be answered before it can be evaluated.' });
    }
    const existing = await Evaluation.findOne({ sessionId: session._id, questionId });
    if (existing && existing.overallScore !== null && existing.overallScore !== undefined) {
      return res.status(200).json({ evaluation: existing });
    }
    try {
      const result = await evaluateAnswer({
        questionText: sessionQuestion.questionText,
        topic: sessionQuestion.topic,
        difficulty: sessionQuestion.difficulty,
        transcript: answer.transcript
      });
      const saved = await Evaluation.findOneAndUpdate(
        { sessionId: session._id, questionId },
        {
          scoreAccuracy: result.scoreAccuracy,
          scoreDepth: result.scoreDepth,
          scoreClarity: result.scoreClarity,
          scoreRelevance: result.scoreRelevance,
          scoreCommunication: result.scoreCommunication,
          overallScore: result.overallScore,
          feedback: result.feedback,
          confidence: result.confidence
        },
        { upsert: true, new: true, runValidators: true }
      );
      return res.status(200).json({ evaluation: saved });
    } catch (err) {
      const saved = await Evaluation.findOneAndUpdate(
        { sessionId: session._id, questionId },
        {
          scoreAccuracy: null,
          scoreDepth: null,
          scoreClarity: null,
          scoreRelevance: null,
          scoreCommunication: null,
          overallScore: null,
          feedback: 'Evaluation pending — AI service failed, please retry.',
          confidence: 'low'
        },
        { upsert: true, new: true, runValidators: true }
      );
      return res.status(200).json({ evaluation: saved });
    }
  } catch (err) {
    return res.status(500).json({ error: 'Failed to retry evaluation.' });
  }
});
router.get('/:id/evaluations', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    const questions = await SessionQuestion.find({ sessionId: session._id }).sort({ position: 1 });
    const evaluations = await Evaluation.find({ sessionId: session._id });
    const positionByQuestion = {};
    questions.forEach((item) => {
      positionByQuestion[item.questionId] = item.position;
    });
    const ordered = evaluations
      .map((item) => ({ evaluation: item, position: positionByQuestion[item.questionId] === undefined ? 9999 : positionByQuestion[item.questionId] }))
      .sort((a, b) => a.position - b.position)
      .map((item) => item.evaluation);
    return res.status(200).json({ evaluations: ordered });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get session evaluations.' });
  }
});
router.get('/:id/report', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    const questions = await SessionQuestion.find({ sessionId: session._id }).sort({ position: 1 });
    const answers = await Answer.find({ sessionId: session._id });
    const evaluations = await Evaluation.find({ sessionId: session._id });
    const answerByQuestion = {};
    answers.forEach((item) => {
      answerByQuestion[item.questionId] = item;
    });
    const evaluationByQuestion = {};
    evaluations.forEach((item) => {
      evaluationByQuestion[item.questionId] = item;
    });
    const answeredCount = answers.filter((item) => item.status === 'answered').length;
    const skippedCount = answers.filter((item) => item.status === 'skipped').length;
    const evaluatedList = evaluations.filter((item) => item.overallScore !== null && item.overallScore !== undefined);
    const pendingCount = evaluations.filter((item) => {
      const answer = answerByQuestion[item.questionId];
      return (item.overallScore === null || item.overallScore === undefined) && answer && answer.status === 'answered';
    }).length;
    const overallScore = evaluatedList.length === 0
      ? null
      : Math.round((evaluatedList.reduce((sum, item) => sum + item.overallScore, 0) / evaluatedList.length) * 10) / 10;
    const criteria = [
      { key: 'scoreAccuracy', name: 'Accuracy', tip: 'Revise the core concepts and check each fact before answering.' },
      { key: 'scoreDepth', name: 'Depth', tip: 'Add the why and how behind the answer, with one concrete example.' },
      { key: 'scoreClarity', name: 'Clarity', tip: 'Answer in short, clear sentences and avoid filler words.' },
      { key: 'scoreRelevance', name: 'Relevance', tip: 'Answer only what the question asks and cut unrelated details.' },
      { key: 'scoreCommunication', name: 'Communication', tip: 'Speak at a steady pace and structure the answer with a clear start and end.' }
    ];
    const averages = criteria.map((item) => ({
      name: item.name,
      average: evaluatedList.length === 0
        ? null
        : Math.round((evaluatedList.reduce((sum, entry) => sum + entry[item.key], 0) / evaluatedList.length) * 10) / 10,
      tip: item.tip
    }));
    const sortedDesc = averages.filter((item) => item.average !== null).sort((a, b) => b.average - a.average);
    const sortedAsc = averages.filter((item) => item.average !== null).sort((a, b) => a.average - b.average);
    let strengths = [];
    if (sortedDesc.length > 0) {
      strengths = sortedDesc.filter((item) => item.average >= 7).slice(0, 2).map((item) => ({ name: item.name, average: item.average }));
    }
    const improvementAreas = sortedAsc.slice(0, 2).map((item) => ({ name: item.name, average: item.average, tip: item.tip }));
    const isComplete = session.status === 'completed';
    let summary;
    if (evaluatedList.length === 0) {
      summary = 'No evaluated answers yet — press Evaluate first.';
    } else {
      const strongest = sortedDesc[0];
      const weakest = sortedAsc[0];
      summary = 'Overall score ' + overallScore + ' out of 10 across ' + evaluatedList.length + ' evaluated answer' + (evaluatedList.length === 1 ? '' : 's') + ' (' + answeredCount + ' answered, ' + skippedCount + ' skipped). Strongest area is ' + strongest.name + ' at ' + strongest.average + ' out of 10, weakest is ' + weakest.name + ' at ' + weakest.average + ' out of 10.';
    }
    if (!isComplete) {
      summary = 'Incomplete interview — ' + summary;
    }
    const items = questions.map((item) => {
      const answer = answerByQuestion[item.questionId];
      const evaluation = evaluationByQuestion[item.questionId];
      const hasScore = evaluation && evaluation.overallScore !== null && evaluation.overallScore !== undefined;
      return {
        questionId: item.questionId,
        position: item.position,
        questionText: item.questionText,
        topic: item.topic,
        difficulty: item.difficulty,
        transcript: answer ? answer.transcript : '',
        status: answer ? answer.status : 'pending',
        scores: hasScore ? {
          accuracy: evaluation.scoreAccuracy,
          depth: evaluation.scoreDepth,
          clarity: evaluation.scoreClarity,
          relevance: evaluation.scoreRelevance,
          communication: evaluation.scoreCommunication,
          overall: evaluation.overallScore
        } : null,
        feedback: evaluation ? evaluation.feedback : '',
        confidence: evaluation ? evaluation.confidence : null
      };
    });
    return res.status(200).json({
      session: { id: session._id, topics: session.topics, difficulty: session.difficulty, questionCount: session.questionCount, status: session.status, createdAt: session.createdAt },
      counts: { total: questions.length, answered: answeredCount, skipped: skippedCount, evaluated: evaluatedList.length, pending: pendingCount },
      overallScore,
      summary,
      strengths,
      improvementAreas,
      items,
      isComplete
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to build report.' });
  }
});
module.exports = router;
