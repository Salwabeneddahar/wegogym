const { NotificationSchedule } = require('../models');
const { v4: uuidv4 } = require('uuid');

async function listSchedules(req, res) {
  try {
    const userId = req.userId;
    const schedules = await NotificationSchedule.findAll({ where: { user_id: userId }, order: [['scheduled_at', 'ASC']] });
    res.json(schedules);
  } catch (err) {
    console.error('listSchedules error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function createSchedule(req, res) {
  try {
    const userId = req.userId;
    const payload = req.body || {};
    const id = payload.id || `ns-${uuidv4()}`;
    const schedule = await NotificationSchedule.create(Object.assign({ id, user_id: userId, status: 'scheduled' }, payload));
    res.status(201).json(schedule);
  } catch (err) {
    console.error('createSchedule error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function cancelSchedule(req, res) {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const schedule = await NotificationSchedule.findOne({ where: { id, user_id: userId } });
    if (!schedule) return res.status(404).json({ error: 'Not found' });
    schedule.status = 'canceled';
    await schedule.save();
    res.json(schedule);
  } catch (err) {
    console.error('cancelSchedule error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { listSchedules, createSchedule, cancelSchedule };
