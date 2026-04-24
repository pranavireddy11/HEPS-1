const express = require('express');
const router = express.Router();
const MealLog = require('../models/MealLog');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// Log a meal
router.post('/log', async (req, res) => {
  if (req.user.role !== 'caregiver') return res.status(403).json({ error: 'Forbidden' });
  const { childId, mealType, foodItem, nutrients } = req.body;

  try {
    const meal = new MealLog({
      child: childId,
      mealType,
      foodItem,
      nutrients
    });
    await meal.save();
    res.status(201).json(meal);
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

// Get meals for a child
router.get('/:childId', async (req, res) => {
  try {
    const meals = await MealLog.find({ child: req.params.childId }).sort({ date: -1 });
    res.json(meals);
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
