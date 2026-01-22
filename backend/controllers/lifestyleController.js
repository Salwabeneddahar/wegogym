const { LifestyleTask } = require('../models');
const { v4: uuidv4 } = require('uuid');

async function getTasks(req, res) {
  try {
    const userId = req.userId;
    const tasks = await LifestyleTask.findAll({ where: { user_id: userId }, order: [['created_at', 'ASC']] });
    res.json(tasks);
  } catch (err) {
    console.error('getTasks error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function saveTask(req, res) {
  try {
    const userId = req.userId;
    const payload = req.body || {};
    const id = payload.id || `task-${uuidv4()}`;
    const newTask = await LifestyleTask.create(Object.assign({ id, user_id: userId }, payload));
    res.status(201).json(newTask);
  } catch (err) {
    console.error('saveTask error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function updateTasks(req, res) {
  try {
    const userId = req.userId;
    const updatedTasks = req.body || [];
    // Simplest approach: upsert each task provided and remove those not present
    const incomingIds = updatedTasks.map(t => t.id).filter(Boolean);
    // Upsert incoming
    for (const t of updatedTasks) {
      const id = t.id || `task-${uuidv4()}`;
      await LifestyleTask.upsert(Object.assign({ id, user_id: userId }, t));
    }
    // Optionally remove tasks not present
    await LifestyleTask.destroy({ where: { user_id: userId, id: { [require('sequelize').Op.notIn]: incomingIds } } });
    const tasks = await LifestyleTask.findAll({ where: { user_id: userId }, order: [['created_at', 'ASC']] });
    res.json(tasks);
  } catch (err) {
    console.error('updateTasks error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function deleteTask(req, res) {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const deleted = await LifestyleTask.destroy({ where: { user_id: userId, id } });
    if (!deleted) return res.status(404).json({ error: 'Not found' });
    res.status(204).end();
  } catch (err) {
    console.error('deleteTask error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { getTasks, saveTask, updateTasks, deleteTask };
