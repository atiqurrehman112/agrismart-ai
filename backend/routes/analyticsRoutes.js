const express = require('express');
const ChatHistory = require('../models/ChatHistory');
const DiseaseReport = require('../models/DiseaseReport');
const IrrigationLog = require('../models/IrrigationLog');
const CropRecommendation = require('../models/CropRecommendation');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/summary', protect, async (req, res) => {
  const user = req.user._id;
  const [chatHistory, diseaseReports, irrigationLogs, cropRecommendations] = await Promise.all([
    ChatHistory.findOne({ user }),
    DiseaseReport.find({ user }).sort({ createdAt: -1 }).limit(5),
    IrrigationLog.find({ user }).sort({ createdAt: -1 }).limit(5),
    CropRecommendation.find({ user }).sort({ createdAt: -1 }).limit(5)
  ]);

  const chatCount = chatHistory?.messages?.filter((msg) => msg.role === 'user').length || 0;
  const diseaseReportsCount = await DiseaseReport.countDocuments({ user });
  const irrigationAdviceCount = await IrrigationLog.countDocuments({ user });
  const cropRecommendationCount = await CropRecommendation.countDocuments({ user });

  const recentActivity = [
    ...(chatHistory?.messages || []).slice(-5).map((item) => ({ type: 'AI Chat', detail: item.content, createdAt: item.createdAt })),
    ...diseaseReports.map((item) => ({ type: 'Disease Report', detail: item.cropName, createdAt: item.createdAt })),
    ...irrigationLogs.map((item) => ({ type: 'Irrigation Advice', detail: item.crop, createdAt: item.createdAt })),
    ...cropRecommendations.map((item) => ({ type: 'Crop Recommendation', detail: item.location, createdAt: item.createdAt }))
  ]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 10);

  res.json({
    cards: { chatCount, diseaseReportsCount, irrigationAdviceCount, cropRecommendationCount },
    recentActivity
  });
});

module.exports = router;
