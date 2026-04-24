const mongoose = require('mongoose');

const mealLogSchema = new mongoose.Schema({
  child: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Child',
    required: true,
  },
  mealType: {
    type: String,
    enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack'],
    required: true,
  },
  foodItem: {
    type: String,
    required: true,
  },
  nutrients: {
    protein: Number, // grams
    carbs: Number, // grams
    fats: Number, // grams
    calories: Number,
  },
  date: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('MealLog', mealLogSchema);
