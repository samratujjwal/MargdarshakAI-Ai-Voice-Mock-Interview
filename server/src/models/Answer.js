const mongoose = require('mongoose');
const answerSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
    questionId: { type: String, required: true },
    transcript: { type: String, default: '' },
    status: { type: String, enum: ['answered', 'skipped', 'pending'], default: 'pending' },
    idempotencyKey: { type: String, index: true }
  },
  { timestamps: true }
);
answerSchema.index({ sessionId: 1, questionId: 1 }, { unique: true });
module.exports = mongoose.model('Answer', answerSchema);
