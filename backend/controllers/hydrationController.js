const { HydrationLog } = require('../models');
const { v4: uuidv4 } = require('uuid');

async function listHydration(req, res) {
  try {
    const userId = req.userId;
    const logs = await HydrationLog.findAll({ where: { user_id: userId }, order: [['logged_at','DESC']] });
    res.json(logs);
  } catch (err) {
    console.error('listHydration error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function addHydration(req, res) {
  try {
    const userId = req.userId;
    const payload = req.body || {};
    const id = payload.id || `hyd-${uuidv4()}`;
    const record = await HydrationLog.create(Object.assign({ id, user_id: userId }, payload));
    res.status(201).json(record);
  } catch (err) {
    console.error('addHydration error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function deleteHydration(req, res) {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const deleted = await HydrationLog.destroy({ where: { id, user_id: userId } });
    if (!deleted) return res.status(404).json({ error: 'Not found' });
    res.status(204).end();
  } catch (err) {
    console.error('deleteHydration error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { listHydration, addHydration, deleteHydration };
