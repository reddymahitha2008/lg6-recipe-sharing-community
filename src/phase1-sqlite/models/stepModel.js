const { getDb } = require('../database/connection');

const StepModel = {
  create({ recipeId, stepNumber, instruction, duration = 0 }) {
    const db = getDb();
    const result = db
      .prepare('INSERT INTO steps (recipe_id, step_number, instruction, duration) VALUES (?, ?, ?, ?)')
      .run(recipeId, stepNumber, instruction, duration);
    return this.findById(result.lastInsertRowid);
  },

  findById(id) {
    const db = getDb();
    return db
      .prepare(
        `SELECT s.id, s.recipe_id, s.step_number, s.instruction, s.duration,
                r.user_id AS recipe_owner_id
         FROM steps s
         INNER JOIN recipes r ON s.recipe_id = r.id
         WHERE s.id = ?`
      )
      .get(id);
  },

  findByRecipeId(recipeId) {
    const db = getDb();
    return db
      .prepare('SELECT id, recipe_id, step_number, instruction, duration FROM steps WHERE recipe_id = ? ORDER BY step_number ASC')
      .all(recipeId);
  },

  update(id, { stepNumber, instruction, duration }) {
    const db = getDb();
    const existing = this.findById(id);
    if (!existing) return null;

    const nextNumber = stepNumber !== undefined ? stepNumber : existing.step_number;
    const nextInstruction = instruction !== undefined ? instruction : existing.instruction;
    const nextDuration = duration !== undefined ? duration : existing.duration;

    db.prepare('UPDATE steps SET step_number = ?, instruction = ?, duration = ? WHERE id = ?').run(
      nextNumber,
      nextInstruction,
      nextDuration,
      id
    );
    return this.findById(id);
  },

  delete(id) {
    const db = getDb();
    const result = db.prepare('DELETE FROM steps WHERE id = ?').run(id);
    return result.changes > 0;
  }
};

module.exports = StepModel;
