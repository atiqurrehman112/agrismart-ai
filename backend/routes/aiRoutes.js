const express = require('express');
const Groq = require('groq-sdk');
const ChatHistory = require('../models/ChatHistory');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || 'missing-key' });
const model = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

async function askGroq(messages, fallback) {
  if (!process.env.GROQ_API_KEY) {
    return `${fallback}\n\nNote: AI service is not configured yet. Ask the administrator to add GROQ_API_KEY in backend/.env for full smart responses.`;
  }

  try {
    const completion = await groq.chat.completions.create({
      model,
      messages,
      temperature: 0.35,
      max_tokens: 1100
    });
    return completion.choices?.[0]?.message?.content || fallback;
  } catch (error) {
    return `${fallback}\n\nNote: AI service is temporarily unavailable. Please try again later.`;
  }
}

router.post('/chat', protect, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: 'Message is required' });

    const prompt = `You are AgriSmart AI, an expert agriculture advisor for Pakistani farmers.

Use simple farmer-friendly language and practical field guidance for crops, soil, weather, irrigation, pests, fertilizer, disease, and harvesting. Avoid fake certainty. If the farmer's issue is incomplete, ask 2-4 useful follow-up questions. Mention pesticide/fertilizer safety when relevant.

Always use this response format:
Problem Understanding
Possible Causes
Questions I Need
Recommended Action
Safety Note
Next Step

End with a short action plan. Keep advice practical for Pakistan's common crops, climate, local farming routines, and extension-service context.`;
    const reply = await askGroq(
      [
        { role: 'system', content: prompt },
        { role: 'user', content: message }
      ],
      'Problem Understanding\nI can help with crop, irrigation, fertilizer, pest, disease, and harvesting guidance, but I need a few more field details.\n\nPossible Causes\nThe issue may be linked to weather stress, irrigation, soil fertility, pests, disease, or crop stage.\n\nQuestions I Need\n1. Which crop and variety are you growing?\n2. What is your district or nearest city?\n3. What crop stage is it in?\n4. What symptoms do you see on leaves, stem, fruit, or soil?\n\nRecommended Action\nCheck the affected area, note when symptoms started, and avoid applying chemicals until the problem is clearer.\n\nSafety Note\nUse gloves, mask, and label instructions for any pesticide or fertilizer. Do not mix chemicals without expert advice.\n\nNext Step\nSend crop, location, crop age, symptoms, and recent watering/fertilizer details.'
    );

    let history = await ChatHistory.findOne({ user: req.user._id });
    if (!history) history = await ChatHistory.create({ user: req.user._id, messages: [] });
    history.messages.push({ role: 'user', content: message }, { role: 'assistant', content: reply });
    await history.save();

    res.json({ reply });
  } catch (error) {
    res.status(500).json({ message: 'AI chat failed', error: error.message });
  }
});

router.get('/history', protect, async (req, res) => {
  const history = await ChatHistory.findOne({ user: req.user._id });
  res.json({ messages: history?.messages || [] });
});

router.delete('/history', protect, async (req, res) => {
  await ChatHistory.findOneAndUpdate(
    { user: req.user._id },
    { $set: { messages: [] } },
    { upsert: true, new: true }
  );
  res.json({ message: 'Chat history cleared' });
});

module.exports = router;
