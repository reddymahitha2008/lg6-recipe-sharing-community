const { getDb } = require('../database/connection');

const RatingModel = {
  create({ userId, recipeId, rating, review = null }) {
    const db = getDb();
    const result = db
      .prepare('INSERT INTO ratings (user_id, recipe_id, rating, review) VALUES (?, ?, ?, ?)')
      .run(userId, recipeId, rating, review);
    return this.findById(result.lastInsertRowid);
  },

  findById(id) {
    const db = getDb();
    return db
      .prepare(
        `SELECT rt.id, rt.user_id, u.name AS reviewer_name, rt.recipe_id, rt.rating, rt.review,
                rt.created_at, rt.updated_at
         FROM ratings rt
         INNER JOIN users u ON rt.user_id = u.id
         WHERE rt.id = ?`
      )
      .get(id);
  },

  findByRecipeId(recipeId) {
    const db = getDb();
    return db
      .prepare(
        `SELECT rt.id, rt.user_id, u.name AS reviewer_name, rt.recipe_id, rt.rating, rt.review,
                rt.created_at, rt.updated_at
         FROM ratings rt
         INNER JOIN users u ON rt.user_id = u.id
         WHERE rt.recipe_id = ?
         ORDER BY rt.created_at DESC, rt.id DESC`
      )
      .all(recipeId);
  },

  update(id, { rating, review }) {
    const db = getDb();
    const existing = this.findById(id);
    if (!existing) return null;

    const nextRating = rating !== undefined ? rating : existing.rating;
    const nextReview = review !== undefined ? review : existing.review;

    db.prepare(
      'UPDATE ratings SET rating = ?, review = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(nextRating, nextReview, id);

    return this.findById(id);
  },

  delete(id) {
    const db = getDb();
    const result = db.prepare('DELETE FROM ratings WHERE id = ?').run(id);
    return result.changes > 0;
  }
};

module.exports = RatingModel;
