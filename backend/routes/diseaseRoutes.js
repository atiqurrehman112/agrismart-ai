const express = require('express');
const multer = require('multer');
const path = require('path');
const Groq = require('groq-sdk');
const DiseaseReport = require('../models/DiseaseReport');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || 'missing-key' });
const model = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`)
});
const upload = multer({ storage });

router.post('/analyze', protect, upload.single('image'), async (req, res) => {
  try {
    const { cropName, symptoms } = req.body;
    if (!cropName || !symptoms) return res.status(400).json({ message: 'Crop name and symptoms are required' });

    const prompt = `A Pakistani farmer reports crop: ${cropName}. Symptoms: ${symptoms}.

If important details are missing, ask for crop age, affected plant part, color/shape of spots, whether leaves are curling/yellowing, watering routine, recent fertilizer or spray, and recent rain/humidity.

Return a structured advisory with these exact headings:
Possible Disease
Confidence
Symptoms Matching
Immediate Action
Organic Treatment
Chemical Treatment
Prevention
When to Contact Expert

Include this disclaimer: Advisory only, not a laboratory diagnosis. Avoid fake certainty and recommend local agriculture expert support when the case is serious.`;
    let aiReport = 'Possible Disease\nNeeds expert review.\n\nConfidence\nLow without field inspection or lab testing.\n\nSymptoms Matching\nPlease share crop age, affected part, spot color, watering routine, recent rain/humidity, and any fertilizer or spray used.\n\nImmediate Action\nSeparate badly affected leaves if possible, avoid overhead watering, and monitor if the issue is spreading.\n\nOrganic Treatment\nImprove airflow, remove infected debris, and keep the field clean.\n\nChemical Treatment\nConsult a local agriculture expert before spraying and follow the pesticide label exactly.\n\nPrevention\nUse clean seed, crop rotation, balanced irrigation, and avoid excess nitrogen.\n\nWhen to Contact Expert\nContact an agriculture expert if symptoms spread quickly, plants wilt, or fruit/grain yield is at risk.\n\nDisclaimer\nAdvisory only, not a laboratory diagnosis.';

    if (process.env.GROQ_API_KEY) {
      try {
        const completion = await groq.chat.completions.create({
          model,
          messages: [
            { role: 'system', content: 'You are an agriculture disease advisory assistant for Pakistani farmers. Be practical, careful, structured, and farmer-friendly.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.3,
          max_tokens: 1000
        });
        aiReport = completion.choices?.[0]?.message?.content || aiReport;
      } catch (error) {
        aiReport += '\n\nAI Note\nThe AI service is temporarily unavailable, so this fallback advisory was generated from safety rules.';
      }
    } else {
      aiReport += '\n\nAI Note\nGroq API key is missing. Add GROQ_API_KEY in backend/.env for smarter disease advisory responses.';
    }

    const report = await DiseaseReport.create({
      user: req.user._id,
      cropName,
      symptoms,
      imagePath: req.file ? `/uploads/${req.file.filename}` : '',
      aiReport
    });

    res.status(201).json({ report });
  } catch (error) {
    res.status(500).json({ message: 'Disease analysis failed', error: error.message });
  }
});

router.get('/reports', protect, async (req, res) => {
  const reports = await DiseaseReport.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ reports });
});

module.exports = router;
