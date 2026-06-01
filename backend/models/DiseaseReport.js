const mongoose = require('mongoose');

const diseaseReportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    cropName: { type: String, required: true },
    symptoms: { type: String, required: true },
    imagePath: { type: String },
    aiReport: { type: String, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('DiseaseReport', diseaseReportSchema);
