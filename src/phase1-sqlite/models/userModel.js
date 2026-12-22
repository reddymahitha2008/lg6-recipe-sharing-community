const { getDb } = require('../database/connection');

const UserModel = {
  create({ name, email, passwordHash, role = 'cook' }) {
    const db = getDb();
    const stmt = db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    );
    const result = stmt.run(name, email, passwordHash, role);
    return this.findById(result.lastInsertRowid);
  },

  findById(id) {
    const db = getDb();
    return db
      .prepare('SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?')
      .get(id);
  },

  findByEmailWithPassword(email) {
    const db = getDb();
    return db
      .prepare('SELECT id, name, email, password_hash, role, created_at, updated_at FROM users WHERE email = ?')
      .get(email);
  },

  findAll() {
    const db = getDb();
    return db
      .prepare('SELECT id, name, email, role, created_at, updated_at FROM users ORDER BY id ASC')
      .all();
  },

  update(id, { name, email, role }) {
    const db = getDb();
    const existing = this.findById(id);
    if (!existing) return null;

    const nextName = name !== undefined ? name : existing.name;
    const nextEmail = email !== undefined ? email : existing.email;
    const nextRole = role !== undefined ? role : existing.role;

    db.prepare(
      'UPDATE users SET name = ?, email = ?, role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(nextName, nextEmail, nextRole, id);

    return this.findById(id);
  },

  delete(id) {
    const db = getDb();
    const result = db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return result.changes > 0;
  }
};

module.exports = UserModel;
