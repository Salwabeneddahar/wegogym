const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/config');
const User = require('../models/User');
const { Op } = require('sequelize');
const Session = require('../models/Session');

const ACCESS_TOKEN_EXPIRES_IN = '15m';
const REFRESH_TOKEN_EXPIRES_DAYS = 30;

const signAccessToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET || 'change_me', { expiresIn: ACCESS_TOKEN_EXPIRES_IN });
};

exports.register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) return res.status(400).json({ message: 'Missing required fields' });

    const existing = await User.findOne({ where: { [Op.or]: [{ email }, { username }] } });
    if (existing) return res.status(409).json({ message: 'Username or email already in use' });

    const hash = await bcrypt.hash(password, 12);
    const id = uuidv4();
    const created = await User.create({ id, username, email, password_hash: hash });

    const accessToken = signAccessToken({ sub: created.id });
    const refreshToken = uuidv4();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000);
    await Session.create({ id: uuidv4(), user_id: created.id, refresh_token: refreshToken, expires_at: expiresAt });

    res.status(201).json({ user: { id: created.id, username: created.username, email: created.email }, accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) return res.status(400).json({ message: 'Missing credentials' });

    const user = await User.findOne({ where: { [Op.or]: [{ email: identifier }, { username: identifier }] } });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const accessToken = signAccessToken({ sub: user.id });
    const refreshToken = uuidv4();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000);
    await Session.create({ id: uuidv4(), user_id: user.id, refresh_token: refreshToken, expires_at: expiresAt });

    res.json({ user: { id: user.id, username: user.username, email: user.email }, accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
};

exports.logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await Session.destroy({ where: { refresh_token: refreshToken } });
    }
    res.json({ message: 'Logged out' });
  } catch (err) {
    next(err);
  }
};

exports.refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ message: 'Missing refresh token' });

    const sess = await Session.findOne({ where: { refresh_token: refreshToken } });
    if (!sess) return res.status(401).json({ message: 'Invalid refresh token' });
    if (new Date(sess.expires_at) < new Date()) {
      await sess.destroy();
      return res.status(401).json({ message: 'Refresh token expired' });
    }

    const accessToken = signAccessToken({ sub: sess.user_id });
    res.json({ accessToken });
  } catch (err) {
    next(err);
  }
};
