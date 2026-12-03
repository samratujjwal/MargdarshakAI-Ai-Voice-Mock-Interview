const express = require('express');
const { getQuestions } = require('../providers/questionProvider');
const router = express.Router();
const ALLOWED_TOPICS = ['React', 'Node.js', 'DSA', 'System Design', 'SQL'];
const ALLOWED_DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Mixed'];
router.get('/available', (req, res) => {
  const rawTopics = req.query.topics;
  const topics = Array.isArray(rawTopics)
    ? rawTopics
    : (typeof rawTopics === 'string' ? rawTopics.split(',').map((item) => item.trim()).filter((item) => item !== '') : []);
  const difficulty = req.query.difficulty === undefined ? 'Mixed' : req.query.difficulty;
  if (topics.length === 0) {
    return res.status(400).json({ error: 'Topics must be a non-empty array.' });
  }
  if (!topics.every((topic) => ALLOWED_TOPICS.includes(topic))) {
    return res.status(400).json({ error: 'Each topic must be one of React, Node.js, DSA, System Design, SQL.' });
  }
  if (!ALLOWED_DIFFICULTIES.includes(difficulty)) {
    return res.status(400).json({ error: 'Difficulty must be one of Easy, Medium, Hard, Mixed.' });
  }
  const available = getQuestions({ topics, difficulty, count: 1000 }).length;
  return res.status(200).json({ available });
});
module.exports = router;
