const mongoose = require('mongoose');
const answerSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
    questionId: { type: String, required: true },
    transcript: { type: String, default: '' },
    status: { type: String, enum: ['answered', 'skipped', 'pending'], default: 'pending' }
  },
  { timestamps: true }
);
answerSchema.index({ sessionId: 1 });
module.exports = mongoose.model('Answer', answerSchema);
