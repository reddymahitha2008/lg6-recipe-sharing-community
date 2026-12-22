const { getDb } = require('../database/connection');

const CollectionModel = {
  create({ userId, name, description = null }) {
    const db = getDb();
    const result = db
      .prepare('INSERT INTO collections (user_id, name, description) VALUES (?, ?, ?)')
      .run(userId, name, description);
    return this.findById(result.lastInsertRowid);
  },

  findById(id) {
    const db = getDb();
    return db
      .prepare(
        `SELECT c.id, c.user_id, u.name AS owner_name, c.name, c.description,
                c.created_at, c.updated_at
         FROM collections c
         INNER JOIN users u ON c.user_id = u.id
         WHERE c.id = ?`
      )
      .get(id);
  },

  findAll() {
    const db = getDb();
    return db
      .prepare(
        `SELECT c.id, c.user_id, u.name AS owner_name, c.name, c.description,
                c.created_at, c.updated_at, COUNT(cr.recipe_id) AS recipe_count
         FROM collections c
         INNER JOIN users u ON c.user_id = u.id
         LEFT JOIN collection_recipes cr ON cr.collection_id = c.id
         GROUP BY c.id
         ORDER BY c.created_at DESC, c.id DESC`
      )
      .all();
  },

  findByUserId(userId) {
    const db = getDb();
    return db
      .prepare(
        `SELECT c.id, c.user_id, u.name AS owner_name, c.name, c.description,
                c.created_at, c.updated_at, COUNT(cr.recipe_id) AS recipe_count
         FROM collections c
         INNER JOIN users u ON c.user_id = u.id
         LEFT JOIN collection_recipes cr ON cr.collection_id = c.id
         WHERE c.user_id = ?
         GROUP BY c.id
         ORDER BY c.created_at DESC, c.id DESC`
      )
      .all(userId);
  },

  update(id, { name, description }) {
    const db = getDb();
    const existing = this.findById(id);
    if (!existing) return null;

    const nextName = name !== undefined ? name : existing.name;
    const nextDesc = description !== undefined ? description : existing.description;

    db.prepare(
      'UPDATE collections SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(nextName, nextDesc, id);

    return this.findById(id);
  },

  delete(id) {
    const db = getDb();
    const result = db.prepare('DELETE FROM collections WHERE id = ?').run(id);
    return result.changes > 0;
  }
};

module.exports = CollectionModel;
