const { getDb } = require('../database/connection');

const RecipeIngredientModel = {
  create({ recipeId, ingredientId, quantity, unit }) {
    const db = getDb();
    const result = db
      .prepare('INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit) VALUES (?, ?, ?, ?)')
      .run(recipeId, ingredientId, quantity, unit);
    return this.findById(result.lastInsertRowid);
  },

  findById(id) {
    const db = getDb();
    return db
      .prepare(
        `SELECT ri.id, ri.recipe_id, ri.ingredient_id, i.name AS ingredient_name,
                ri.quantity, ri.unit, i.default_unit, i.density, r.user_id AS recipe_owner_id
         FROM recipe_ingredients ri
         INNER JOIN ingredients i ON ri.ingredient_id = i.id
         INNER JOIN recipes r ON ri.recipe_id = r.id
         WHERE ri.id = ?`
      )
      .get(id);
  },

  findByRecipeId(recipeId) {
    const db = getDb();
    return db
      .prepare(
        `SELECT ri.id, ri.recipe_id, ri.ingredient_id, i.name AS name,
                ri.quantity, ri.unit, i.default_unit, i.density
         FROM recipe_ingredients ri
         INNER JOIN ingredients i ON ri.ingredient_id = i.id
         WHERE ri.recipe_id = ?
         ORDER BY ri.id ASC`
      )
      .all(recipeId);
  },

  update(id, { quantity, unit }) {
    const db = getDb();
    const existing = this.findById(id);
    if (!existing) return null;

    const nextQty = quantity !== undefined ? quantity : existing.quantity;
    const nextUnit = unit !== undefined ? unit : existing.unit;

    db.prepare('UPDATE recipe_ingredients SET quantity = ?, unit = ? WHERE id = ?').run(
      nextQty,
      nextUnit,
      id
    );
    return this.findById(id);
  },

  delete(id) {
    const db = getDb();
    const result = db.prepare('DELETE FROM recipe_ingredients WHERE id = ?').run(id);
    return result.changes > 0;
  }
};

module.exports = RecipeIngredientModel;
