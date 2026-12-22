const { getDb } = require('../database/connection');

const IngredientModel = {
  create({ name, defaultUnit, density = null }) {
    const db = getDb();
    const result = db
      .prepare('INSERT INTO ingredients (name, default_unit, density) VALUES (?, ?, ?)')
      .run(name, defaultUnit, density !== undefined ? density : null);
    return this.findById(result.lastInsertRowid);
  },

  findById(id) {
    const db = getDb();
    return db.prepare('SELECT id, name, default_unit, density, created_at FROM ingredients WHERE id = ?').get(id);
  },

  findAll() {
    const db = getDb();
    return db.prepare('SELECT id, name, default_unit, density, created_at FROM ingredients ORDER BY name ASC').all();
  },

  update(id, { name, defaultUnit, density }) {
    const db = getDb();
    const existing = this.findById(id);
    if (!existing) return null;

    const nextName = name !== undefined ? name : existing.name;
    const nextUnit = defaultUnit !== undefined ? defaultUnit : existing.default_unit;
    const nextDensity = density !== undefined ? density : existing.density;

    db.prepare('UPDATE ingredients SET name = ?, default_unit = ?, density = ? WHERE id = ?').run(
      nextName,
      nextUnit,
      nextDensity,
      id
    );
    return this.findById(id);
  },

  delete(id) {
    const db = getDb();
    const result = db.prepare('DELETE FROM ingredients WHERE id = ?').run(id);
    return result.changes > 0;
  }
};

module.exports = IngredientModel;
