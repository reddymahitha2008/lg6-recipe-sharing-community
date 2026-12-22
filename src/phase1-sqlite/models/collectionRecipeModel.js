const { getDb } = require('../database/connection');

const CollectionRecipeModel = {
  addRecipe(collectionId, recipeId) {
    const db = getDb();
    const result = db
      .prepare('INSERT INTO collection_recipes (collection_id, recipe_id) VALUES (?, ?)')
      .run(collectionId, recipeId);
    return {
      id: result.lastInsertRowid,
      collection_id: collectionId,
      recipe_id: recipeId
    };
  },

  findRecipesByCollectionId(collectionId) {
    const db = getDb();
    return db
      .prepare(
        `SELECT r.id, r.user_id, u.name AS author_name, r.title, r.description,
                r.cuisine, r.diet_type, r.cooking_time, r.preparation_time,
                r.servings, r.image_path, cr.added_at,
                COALESCE(ROUND(AVG(rt.rating), 2), 0) AS average_rating
         FROM collection_recipes cr
         INNER JOIN recipes r ON cr.recipe_id = r.id
         INNER JOIN users u ON r.user_id = u.id
         LEFT JOIN ratings rt ON rt.recipe_id = r.id
         WHERE cr.collection_id = ?
         GROUP BY r.id, cr.added_at
         ORDER BY cr.added_at DESC`
      )
      .all(collectionId);
  },

  removeRecipe(collectionId, recipeId) {
    const db = getDb();
    const result = db
      .prepare('DELETE FROM collection_recipes WHERE collection_id = ? AND recipe_id = ?')
      .run(collectionId, recipeId);
    return result.changes > 0;
  }
};

module.exports = CollectionRecipeModel;
