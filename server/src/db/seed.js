const dotenv = require('dotenv');
dotenv.config();
const mongoose = require('mongoose');
const connectDB = require('./connection');
const Session = require('../models/Session');
const SessionQuestion = require('../models/SessionQuestion');
const { getQuestions } = require('../providers/questionProvider');
async function seed() {
  await connectDB();
  const topics = ['React', 'Node.js', 'DSA', 'System Design', 'SQL'];
  const questions = getQuestions({ topics, difficulty: 'Mixed', count: 5 });
  const session = await Session.create({ topics, difficulty: 'Medium', questionCount: questions.length, status: 'created' });
  const docs = questions.map((question, index) => ({
    sessionId: session._id,
    questionId: question.id,
    questionText: question.text,
    category: question.category,
    topic: question.topic,
    difficulty: question.difficulty,
    position: index + 1
  }));
  await SessionQuestion.insertMany(docs);
  console.log(`Seeded session ${session._id} with ${questions.length} questions`);
  await mongoose.disconnect();
}
seed().catch(async (err) => {
  console.error('Seed failed', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
