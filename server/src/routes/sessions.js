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
    return res.status(200).json({ sessions });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to list sessions.' });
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
    const savedAnswer = await Answer.findOneAndUpdate(
      { sessionId: session._id, questionId },
      { transcript: answerStatus === 'skipped' ? '' : transcript.trim(), status: answerStatus },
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
    for (const answer of orderedAnswers) {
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
module.exports = router;
