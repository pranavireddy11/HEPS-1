const express = require('express');
const router = express.Router();
const Child = require('../models/Child');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// Get all children for the logged-in user
router.get('/', async (req, res) => {
  try {
    const children = req.user.role === 'caregiver'
      ? await Child.find({ caregiver: req.user.id })
      : await Child.find(); // A pediatrician might fetch all, or we restrict it by appointment later.
    res.json(children);
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

// Add a new child
router.post('/', async (req, res) => {
  if (req.user.role !== 'caregiver') return res.status(403).json({ error: 'Forbidden' });
  const { name, age, gender, height, weight, allergies, preferences } = req.body;

  try {
    const child = new Child({
      caregiver: req.user.id,
      name, age, gender, height, weight, allergies, preferences
    });
    await child.save();
    res.status(201).json(child);
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

// Update child
router.put('/:id', async (req, res) => {
  try {
    const child = await Child.findOneAndUpdate(
      { _id: req.params.id, caregiver: req.user.id },
      req.body,
      { new: true }
    );
    if (!child) return res.status(404).json({ error: 'Child not found' });
    res.json(child);
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

// Delete child
router.delete('/:id', async (req, res) => {
  try {
    const child = await Child.findOneAndDelete({ _id: req.params.id, caregiver: req.user.id });
    if (!child) return res.status(404).json({ error: 'Child not found' });
    res.json({ message: 'Child deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
