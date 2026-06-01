const mongoose = require('mongoose');

const irrigationLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    crop: { type: String, required: true },
    soilType: { type: String, required: true },
    growthStage: { type: String, required: true },
    weather: { type: Object },
    ruleAdvice: { type: Object, required: true },
    aiExplanation: { type: String }
  },
  { timestamps: true }
);

module.exports = mongoose.model('IrrigationLog', irrigationLogSchema);
