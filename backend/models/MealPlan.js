const mongoose = require('mongoose');

const mealPlanSchema = new mongoose.Schema({
  child: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Child',
    required: true,
  },
  weekStartDate: {
    type: Date,
    required: true,
  },
  meals: [{
    day: { type: String, enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] },
    mealType: { type: String, enum: ['Breakfast', 'Lunch', 'Dinner', 'Snacks'] },
    suggestedFood: String,
    nutritionTags: [String], // e.g. ['high-protein', 'iron-rich']
  }],
  generatedAt: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('MealPlan', mealPlanSchema);
