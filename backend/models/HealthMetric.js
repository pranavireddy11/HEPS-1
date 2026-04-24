const mongoose = require('mongoose');

const healthMetricSchema = new mongoose.Schema({
  child: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Child',
    required: true,
  },
  date: {
    type: Date,
    default: Date.now,
  },
  height: {
    type: Number, // in cm
    required: true,
  },
  weight: {
    type: Number, // in kg
    required: true,
  },
  notes: {
    type: String,
  }
});

module.exports = mongoose.model('HealthMetric', healthMetricSchema);
