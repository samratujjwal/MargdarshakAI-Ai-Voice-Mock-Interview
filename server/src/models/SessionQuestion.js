const mongoose = require('mongoose');
const sessionQuestionSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
    questionId: { type: String, required: true },
    questionText: { type: String, required: true },
    category: { type: String, required: true },
    topic: { type: String, required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
    position: { type: Number, required: true }
  },
  { timestamps: true }
);
sessionQuestionSchema.index({ sessionId: 1 });
module.exports = mongoose.model('SessionQuestion', sessionQuestionSchema);
