// In-memory admin user store for local-only admin features (Phase-10)
const admins = [
  { id: 'admin-1', username: 'admin', password: 'password', roles: ['admin'] }
];

module.exports = {
  findByUsername: (username) => admins.find(a => a.username === username) || null,
  findById: (id) => admins.find(a => a.id === id) || null,
  list: () => admins.map(a => ({ id: a.id, username: a.username, roles: a.roles })),
  // Very simple login for demo: returns a token string (not JWT)
  login: (username, password) => {
    const admin = admins.find(a => a.username === username && a.password === password);
    if (!admin) return null;
    // token is just admin id prefixed for demo
    return { token: `demo-admin:${admin.id}`, admin: { id: admin.id, username: admin.username, roles: admin.roles } };
  }
};
