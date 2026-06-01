const mongoose = require('mongoose');

const cropRecommendationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    location: { type: String, required: true },
    soilType: { type: String, required: true },
    season: { type: String, required: true },
    waterAvailability: { type: String, required: true },
    landSize: { type: Number, required: true },
    recommendations: [
      {
        crop: String,
        reason: String,
        waterNeed: String,
        season: String,
        riskLevel: String,
        careDifficulty: String
      }
    ],
    aiExplanation: { type: String }
  },
  { timestamps: true }
);

module.exports = mongoose.model('CropRecommendation', cropRecommendationSchema);
