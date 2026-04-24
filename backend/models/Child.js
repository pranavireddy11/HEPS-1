const mongoose = require('mongoose');

const childSchema = new mongoose.Schema({
  caregiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  age: {
    type: Number,
    required: true,
  },
  gender: {
    type: String,
  },
  height: {
    type: Number, // in cm
  },
  weight: {
    type: Number, // in kg
  },
  allergies: [{
    type: String,
  }],
  preferences: [{
    type: String,
  }],
  status: {
    type: String,
    enum: ['On Track', 'Needs Attention'],
    default: 'On Track',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('Child', childSchema);
