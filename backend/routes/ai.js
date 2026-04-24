const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const model = 'gemini-2.5-pro'; // or gemini-2.0-flash

// Bypass auth locally for AI endpoints since the frontend uses Firebase auth now
// router.use(authMiddleware);

// 1. Nutritional Deficiency Detection
router.post('/deficiency-check', async (req, res) => {
  const { foodLogs, age, weight } = req.body;
  
  const prompt = `
    Analyze the following food logs for a child (Age: ${age}, Weight: ${weight}kg).
    Food Logs: ${JSON.stringify(foodLogs)}
    Identify any potential nutritional deficiencies (iron, protein, vitamins).
    Return the response strictly as a JSON object with properties:
    "alerts": [list of strings], "riskLevel": string (Low, Medium, High), "suggestions": [list of strings].
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    res.json(JSON.parse(response.text));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI generation failed' });
  }
});

// 2. Meal Plan Generator
router.post('/meal-plan', async (req, res) => {
  const { childProfile, preferences, allergies } = req.body;
  
  const prompt = `
    Generate a 7-day weekly meal plan for a child.
    Profile: ${JSON.stringify(childProfile)}
    Preferences: ${preferences.join(', ')}
    Allergies: ${allergies.join(', ')}
    Return strictly JSON with an array "meals" containing objects. Each object should have:
    "day" (Monday-Sunday), "mealType" (Breakfast, Lunch, Dinner, Snacks), "suggestedFood" (string), "nutritionTags" (array of strings).
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    res.json(JSON.parse(response.text));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI generation failed' });
  }
});

// 3. Smart Notifications
router.post('/reminders', async (req, res) => {
  const { upcomingAppointments, recentMeals } = req.body;

  const prompt = `
    Based on upcoming appointments: ${JSON.stringify(upcomingAppointments)}
    And recent meals: ${JSON.stringify(recentMeals)}
    Determine if any smart reminders should be sent to the caregiver (e.g. adjust reminder timing, detect missed meals, send adaptive alerts).
    Return strictly JSON with property "reminders" [list of strings].
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    res.json(JSON.parse(response.text));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI generation failed' });
  }
});

// 4. Growth Analysis
router.post('/growth-analysis', async (req, res) => {
  const { history } = req.body;

  const prompt = `
    Analyze the height and weight history of a child:
    History data: ${JSON.stringify(history)}
    Return strictly JSON with: "growthStatus" (string), "predictions" (string), "alerts" (array of strings).
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    res.json(JSON.parse(response.text));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI generation failed' });
  }
});

module.exports = router;
