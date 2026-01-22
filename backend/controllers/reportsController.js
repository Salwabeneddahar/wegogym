const { PostReport } = require('../models');
const { v4: uuidv4 } = require('uuid');

async function reportPost(req, res) {
  try {
    const reporter = req.userId;
    const { postId } = req.body;
    const { reasonCode, details } = req.body || {};
    if (!postId || !reasonCode) return res.status(400).json({ error: 'postId and reasonCode required' });
    const id = `pr-${uuidv4()}`;
    const rec = await PostReport.create({ id, post_id: postId, reporter_user_id: reporter, reason_code: reasonCode, details });
    res.status(201).json(rec);
  } catch (err) {
    console.error('reportPost error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function listReports(req, res) {
  try {
    const reports = await PostReport.findAll({ order: [['created_at','DESC']] });
    res.json(reports);
  } catch (err) {
    console.error('listReports error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { reportPost, listReports };
