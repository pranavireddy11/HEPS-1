const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// Book appointment
router.post('/', async (req, res) => {
  if (req.user.role !== 'caregiver') return res.status(403).json({ error: 'Only caregivers can book appointments' });
  const { pediatricianId, childId, date, notes } = req.body;

  try {
    const appointment = new Appointment({
      caregiver: req.user.id,
      pediatrician: pediatricianId,
      child: childId,
      date,
      notes
    });
    await appointment.save();
    res.status(201).json(appointment);
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

// Get appointments
router.get('/', async (req, res) => {
  try {
    const query = req.user.role === 'caregiver'
      ? { caregiver: req.user.id }
      : { pediatrician: req.user.id };

    const appointments = await Appointment.find(query)
      .populate('child', 'name age')
      .populate('caregiver', 'username email')
      .populate('pediatrician', 'username email')
      .sort({ date: 1 });
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

// Update appointment status
router.patch('/:id/status', async (req, res) => {
  if (req.user.role !== 'pediatrician') return res.status(403).json({ error: 'Only pediatricians can update status' });
  const { status } = req.body; // Pending / Approved / Completed

  try {
    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, pediatrician: req.user.id },
      { status },
      { new: true }
    );
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    res.json(appointment);
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
