const express = require('express');
const Groq = require('groq-sdk');
const CropRecommendation = require('../models/CropRecommendation');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || 'missing-key' });
const model = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

function recommend({ soilType, season, waterAvailability }) {
  const soil = String(soilType).toLowerCase();
  const cropSeason = String(season).toLowerCase();
  const water = String(waterAvailability).toLowerCase();
  const picks = [];
  const seasonLabel = cropSeason.includes('rabi') || cropSeason.includes('winter') ? 'Rabi / Winter' : 'Kharif / Summer';

  if (cropSeason.includes('rabi') || cropSeason.includes('winter')) {
    picks.push({ crop: 'Wheat', reason: 'Strong winter option for many Pakistani regions.', waterNeed: 'Medium', season: 'Rabi / Winter', riskLevel: 'Low', careDifficulty: 'Easy' });
    picks.push({ crop: 'Potato', reason: 'Performs well in cool season with managed irrigation.', waterNeed: 'Medium', season: 'Rabi / Winter', riskLevel: 'Medium', careDifficulty: 'Medium' });
    picks.push({ crop: 'Onion', reason: 'Suitable where drainage and market access are good.', waterNeed: 'Medium', season: 'Rabi / Winter', riskLevel: 'Medium', careDifficulty: 'Medium' });
  }
  if (cropSeason.includes('kharif') || cropSeason.includes('summer')) {
    picks.push({ crop: 'Rice', reason: 'Good where water availability is high.', waterNeed: 'High', season: 'Kharif / Summer', riskLevel: 'Medium', careDifficulty: 'Medium' });
    picks.push({ crop: 'Cotton', reason: 'Fits warm areas with well-drained soil.', waterNeed: 'Medium', season: 'Kharif / Summer', riskLevel: 'High', careDifficulty: 'Hard' });
    picks.push({ crop: 'Maize', reason: 'Flexible summer crop with moderate water demand.', waterNeed: 'Medium', season: 'Kharif / Summer', riskLevel: 'Medium', careDifficulty: 'Easy' });
  }
  if (water.includes('high')) picks.push({ crop: 'Sugarcane', reason: 'High-value crop but needs reliable water.', waterNeed: 'High', season: 'Annual / Long duration', riskLevel: 'Medium', careDifficulty: 'Hard' });
  if (water.includes('low')) picks.push({ crop: 'Pulses', reason: 'Lower water demand and improves soil fertility.', waterNeed: 'Low', season: seasonLabel, riskLevel: 'Low', careDifficulty: 'Easy' });
  if (soil.includes('loam')) picks.push({ crop: 'Tomato', reason: 'Loam soil supports vegetable production with drainage.', waterNeed: 'Medium', season: seasonLabel, riskLevel: 'High', careDifficulty: 'Hard' });

  const unique = [...new Map(picks.map((item) => [item.crop, item])).values()];
  return unique.slice(0, Math.min(Math.max(unique.length, 3), 5));
}

router.post('/recommend', protect, async (req, res) => {
  try {
    const { location, soilType, season, waterAvailability, landSize } = req.body;
    if (!location || !soilType || !season || !waterAvailability || !landSize) {
      return res.status(400).json({ message: 'location, soilType, season, waterAvailability and landSize are required' });
    }

    const recommendations = recommend(req.body);
    let aiExplanation = 'These 3-5 crops match the selected season, soil and water conditions. Confirm local market prices, seed availability, and irrigation access before planting.';

    if (process.env.GROQ_API_KEY) {
      try {
        const completion = await groq.chat.completions.create({
          model,
          messages: [
            { role: 'system', content: 'You recommend 3-5 practical crops for Pakistani climate and farming conditions. Explain suitability, water need, season, risk, and care difficulty in simple language.' },
            { role: 'user', content: `Location: ${location}, soil: ${soilType}, season: ${season}, water: ${waterAvailability}, land size: ${landSize}. Rule recommendations: ${JSON.stringify(recommendations)}. Give a short practical explanation and mention what the farmer should verify locally before sowing.` }
          ],
          temperature: 0.35,
          max_tokens: 750
        });
        aiExplanation = completion.choices?.[0]?.message?.content || aiExplanation;
      } catch (error) {
        aiExplanation += ' AI explanation is temporarily unavailable, so these cards use rule-based recommendations.';
      }
    } else {
      aiExplanation += ' Add GROQ_API_KEY in backend/.env for enhanced AI explanation.';
    }

    const saved = await CropRecommendation.create({
      user: req.user._id,
      location,
      soilType,
      season,
      waterAvailability,
      landSize,
      recommendations,
      aiExplanation
    });

    res.status(201).json({ result: saved });
  } catch (error) {
    res.status(500).json({ message: 'Crop recommendation failed', error: error.message });
  }
});

router.get('/history', protect, async (req, res) => {
  const history = await CropRecommendation.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ history });
});

module.exports = router;
