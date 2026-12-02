const mongoose = require('mongoose');
const evaluationSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
    questionId: { type: String, required: true },
    scoreAccuracy: { type: Number, min: 0, max: 10 },
    scoreDepth: { type: Number, min: 0, max: 10 },
    scoreClarity: { type: Number, min: 0, max: 10 },
    scoreRelevance: { type: Number, min: 0, max: 10 },
    scoreCommunication: { type: Number, min: 0, max: 10 },
    overallScore: { type: Number, min: 0, max: 10 },
    feedback: { type: String, default: '' },
    confidence: { type: String, enum: ['high', 'low'] }
  },
  { timestamps: true }
);
evaluationSchema.index({ sessionId: 1 });
module.exports = mongoose.model('Evaluation', evaluationSchema);
