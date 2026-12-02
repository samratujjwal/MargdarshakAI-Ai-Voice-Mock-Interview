const mongoose = require('mongoose');
const sessionSchema = new mongoose.Schema(
  {
    topics: { type: [String], required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard', 'Mixed'], required: true },
    questionCount: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ['created', 'active', 'completed'], default: 'created' }
  },
  { timestamps: true }
);
module.exports = mongoose.model('Session', sessionSchema);
