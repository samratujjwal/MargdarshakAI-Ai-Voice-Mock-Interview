const express = require('express');
const mongoose = require('mongoose');
const Session = require('../models/Session');
const SessionQuestion = require('../models/SessionQuestion');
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
module.exports = router;
