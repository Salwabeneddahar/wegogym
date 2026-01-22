// In-memory audit log for local-only demo (Phase-10)
const logs = [];

module.exports = {
  append: (entry) => {
    const e = Object.assign({ id: `audit-${Date.now()}-${Math.floor(Math.random()*1000)}`, timestamp: new Date().toISOString() }, entry);
    logs.push(e);
    return e;
  },
  list: (since) => {
    if (!since) return [...logs];
    const t = new Date(since).getTime();
    return logs.filter(l => new Date(l.timestamp).getTime() >= t);
  },
  clear: () => { logs.length = 0; }
};
