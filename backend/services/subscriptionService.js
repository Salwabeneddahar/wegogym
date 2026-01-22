const fs = require('fs');
const path = require('path');

// Persistent, per-user subscription store (file-backed)
const DATA_DIR = path.join(__dirname, '..', 'db');
const DATA_FILE = path.join(DATA_DIR, 'subscriptions.json');

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify({}), 'utf-8');
}

function loadStore() {
  ensureStore();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.error('[subscriptionService] Failed to load store', e);
    return {};
  }
}

function saveStore(store) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (e) {
    console.error('[subscriptionService] Failed to persist store', e);
  }
}

module.exports = {
  /** Returns plan for a user (defaults to free). */
  getStatus: (userId) => {
    if (!userId) return 'free';
    const store = loadStore();
    return store[userId] || 'free';
  },

  /** Sets plan for a user and persists. */
  setStatus: (userId, status) => {
    if (!userId) return 'free';
    const s = status === 'premium' ? 'premium' : status === 'free' ? 'free' : 'free';
    const store = loadStore();
    store[userId] = s;
    saveStore(store);
    return store[userId];
  },

  /** Returns all subscriptions for admin use. */
  listAll: () => {
    return loadStore();
  }
};
