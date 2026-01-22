const adminService = require('../services/adminService');
const auditService = require('../services/auditService');

exports.login = (req, res) => {
  const { username, password } = req.body || {};
  const result = adminService.login(username, password);
  if (!result) return res.status(401).json({ error: 'Invalid credentials (local demo)' });
  // Record audit
  auditService.append({ actor: result.admin.username, action: 'admin_login', meta: {} });
  return res.json({ token: result.token, admin: result.admin });
};

exports.listAdmins = (req, res) => {
  const list = adminService.list();
  return res.json({ admins: list });
};

exports.getAudit = (req, res) => {
  const since = req.query.since;
  const entries = auditService.list(since);
  return res.json({ entries });
};

exports.appendAudit = (req, res) => {
  const body = req.body || {};
  const entry = auditService.append(body);
  return res.json({ entry });
};

exports.getAllComments = (req, res) => {
  // In local-only mode, return an empty array or comments from in-memory store
  // This endpoint is used by the admin panel to fetch all comments for moderation
  const comments = [];
  return res.json(comments);
};
