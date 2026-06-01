const express = require('express');
const Groq = require('groq-sdk');
const IrrigationLog = require('../models/IrrigationLog');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || 'missing-key' });
const model = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

function buildRuleAdvice({ crop, soilType, growthStage, weather = {} }) {
  const temp = Number(weather.temperature || 0);
  const humidity = Number(weather.humidity || 0);
  const rainExpected = Boolean(weather.rainExpected || weather.rain > 0 || weather.pop > 0.45);
  const cropName = String(crop || '').toLowerCase();
  const stage = String(growthStage || '').toLowerCase();
  const soil = String(soilType || '').toLowerCase();

  let action = 'Light watering';
  let severity = 'Low';
  let bestTime = 'Early morning or late evening';
  let reason = 'Moderate watering keeps crop stress low without wasting water.';
  let waterSavingTip = 'Use field channels carefully, repair leaks, and water the root zone instead of empty spaces.';

  if (rainExpected) {
    action = 'Delay watering';
    severity = 'Medium';
    reason = 'Rain is expected, so irrigation can cause waterlogging and nutrient loss.';
    waterSavingTip = 'Use the expected rain as natural irrigation and check soil moisture again after rainfall.';
  } else if (temp > 35 && humidity < 40) {
    action = 'Water today';
    severity = 'High';
    reason = 'High temperature and low humidity can dry the root zone quickly.';
  } else if (humidity > 80) {
    action = 'Avoid overwatering';
    severity = 'Medium';
    reason = 'High humidity increases disease risk when the field remains wet.';
  }

  if (!rainExpected && soil.includes('sandy')) {
    action = action === 'Avoid overwatering' ? action : 'Light watering';
    severity = severity === 'High' ? 'High' : 'Medium';
    reason += ' Sandy soil drains quickly, so smaller and more frequent watering is better.';
    waterSavingTip = 'Apply smaller irrigations more often and use mulch where practical.';
  }

  if (!rainExpected && soil.includes('clay')) {
    action = action === 'Water today' ? 'Deep watering' : action;
    reason += ' Clay soil holds water longer, so avoid frequent irrigation.';
    waterSavingTip = 'Wait until the top soil starts drying; clay fields can suffer from waterlogging.';
  }

  if (!rainExpected && (stage.includes('flower') || stage.includes('fruit'))) {
    severity = severity === 'Low' ? 'Medium' : severity;
    reason += ' Flowering and fruiting stages are sensitive to water stress.';
  }

  if (!rainExpected && (cropName.includes('rice') || cropName.includes('sugarcane'))) {
    reason += ` ${crop} usually needs more reliable moisture than low-water crops.`;
  }

  return { action, severity, bestTime, reason, waterSavingTip };
}

router.post('/advice', protect, async (req, res) => {
  try {
    const { crop, soilType, growthStage, weather } = req.body;
    if (!crop || !soilType || !growthStage) {
      return res.status(400).json({ message: 'crop, soilType and growthStage are required' });
    }

    const ruleAdvice = buildRuleAdvice({ crop, soilType, growthStage, weather });
    let aiExplanation = `${ruleAdvice.action} (${ruleAdvice.severity}): ${ruleAdvice.reason} Best time: ${ruleAdvice.bestTime}. Water-saving tip: ${ruleAdvice.waterSavingTip}`;

    if (process.env.GROQ_API_KEY) {
      try {
        const completion = await groq.chat.completions.create({
          model,
          messages: [
            { role: 'system', content: 'You are an irrigation advisor for Pakistani farmers. Give clear, practical, water-saving irrigation guidance without fake certainty.' },
            { role: 'user', content: `Crop: ${crop}. Soil: ${soilType}. Growth stage: ${growthStage}. Weather: ${JSON.stringify(weather || {})}. Rule advice: ${JSON.stringify(ruleAdvice)}. Explain in simple language and include timing, risk, and one water-saving action.` }
          ],
          temperature: 0.3,
          max_tokens: 650
        });
        aiExplanation = completion.choices?.[0]?.message?.content || aiExplanation;
      } catch (error) {
        aiExplanation += ' AI explanation is temporarily unavailable, so this advice is based on rule checks.';
      }
    } else {
      aiExplanation += ' Add GROQ_API_KEY in backend/.env for enhanced AI explanation.';
    }

    const log = await IrrigationLog.create({
      user: req.user._id,
      crop,
      soilType,
      growthStage,
      weather,
      ruleAdvice,
      aiExplanation
    });

    res.status(201).json({ advice: log });
  } catch (error) {
    res.status(500).json({ message: 'Irrigation advice failed', error: error.message });
  }
});

router.get('/history', protect, async (req, res) => {
  const history = await IrrigationLog.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ history });
});

module.exports = router;
