const { getDb } = require('../database/connection');

const RecipeModel = {
  create({ userId, title, description, cuisine, dietType, cookingTime, preparationTime = 0, servings = 1 }) {
    const db = getDb();
    const stmt = db.prepare(
      `INSERT INTO recipes (user_id, title, description, cuisine, diet_type, cooking_time, preparation_time, servings)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const result = stmt.run(userId, title, description, cuisine, dietType, cookingTime, preparationTime, servings);
    return this.findById(result.lastInsertRowid);
  },

  findById(id) {
    const db = getDb();
    return db
      .prepare(
        `SELECT r.id, r.user_id, u.name AS author_name, u.email AS author_email,
                r.title, r.description, r.cuisine, r.diet_type, r.cooking_time,
                r.preparation_time, r.servings, r.image_path, r.created_at, r.updated_at,
                COALESCE(ROUND(AVG(rt.rating), 2), 0) AS average_rating,
                COUNT(rt.id) AS rating_count
         FROM recipes r
         INNER JOIN users u ON r.user_id = u.id
         LEFT JOIN ratings rt ON rt.recipe_id = r.id
         WHERE r.id = ?
         GROUP BY r.id`
      )
      .get(id);
  },

  findByUserId(userId) {
    const db = getDb();
    return db
      .prepare(
        `SELECT r.id, r.user_id, u.name AS author_name,
                r.title, r.description, r.cuisine, r.diet_type, r.cooking_time,
                r.preparation_time, r.servings, r.image_path, r.created_at, r.updated_at,
                COALESCE(ROUND(AVG(rt.rating), 2), 0) AS average_rating,
                COUNT(rt.id) AS rating_count
         FROM recipes r
         INNER JOIN users u ON r.user_id = u.id
         LEFT JOIN ratings rt ON rt.recipe_id = r.id
         WHERE r.user_id = ?
         GROUP BY r.id
         ORDER BY r.created_at DESC, r.id DESC`
      )
      .all(userId);
  },

  findAll({ title, ingredient, cuisine, dietType, maxCookingTime, sort = 'newest', page = 1, limit = 10 } = {}) {
    const db = getDb();
    const conditions = [];
    const params = [];

    if (title) {
      conditions.push('LOWER(r.title) LIKE LOWER(?)');
      params.push(`%${title}%`);
    }
    if (cuisine) {
      conditions.push('LOWER(r.cuisine) = LOWER(?)');
      params.push(cuisine);
    }
    if (dietType) {
      conditions.push('LOWER(r.diet_type) = LOWER(?)');
      params.push(dietType);
    }
    if (maxCookingTime) {
      conditions.push('r.cooking_time <= ?');
      params.push(Number(maxCookingTime));
    }
    if (ingredient) {
      conditions.push(
        `EXISTS (
          SELECT 1 FROM recipe_ingredients ri
          INNER JOIN ingredients ing ON ri.ingredient_id = ing.id
          WHERE ri.recipe_id = r.id AND LOWER(ing.name) LIKE LOWER(?)
        )`
      );
      params.push(`%${ingredient}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderClause =
      sort === 'rating'
        ? 'ORDER BY average_rating DESC, rating_count DESC, r.id DESC'
        : 'ORDER BY r.created_at DESC, r.id DESC';

    const offset = (page - 1) * limit;

    const countRow = db
      .prepare(`SELECT COUNT(*) AS total FROM recipes r ${whereClause}`)
      .get(...params);

    const rows = db
      .prepare(
        `SELECT r.id, r.user_id, u.name AS author_name,
                r.title, r.description, r.cuisine, r.diet_type, r.cooking_time,
                r.preparation_time, r.servings, r.image_path, r.created_at, r.updated_at,
                COALESCE(ROUND(AVG(rt.rating), 2), 0) AS average_rating,
                COUNT(rt.id) AS rating_count
         FROM recipes r
         INNER JOIN users u ON r.user_id = u.id
         LEFT JOIN ratings rt ON rt.recipe_id = r.id
         ${whereClause}
         GROUP BY r.id
         ${orderClause}
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset);

    return {
      recipes: rows,
      total: countRow.total
    };
  },

  update(id, fields) {
    const db = getDb();
    const existing = this.findById(id);
    if (!existing) return null;

    const next = {
      title: fields.title !== undefined ? fields.title : existing.title,
      description: fields.description !== undefined ? fields.description : existing.description,
      cuisine: fields.cuisine !== undefined ? fields.cuisine : existing.cuisine,
      diet_type: fields.dietType !== undefined ? fields.dietType : existing.diet_type,
      cooking_time: fields.cookingTime !== undefined ? fields.cookingTime : existing.cooking_time,
      preparation_time: fields.preparationTime !== undefined ? fields.preparationTime : existing.preparation_time,
      servings: fields.servings !== undefined ? fields.servings : existing.servings
    };

    db.prepare(
      `UPDATE recipes
       SET title = ?, description = ?, cuisine = ?, diet_type = ?,
           cooking_time = ?, preparation_time = ?, servings = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(
      next.title,
      next.description,
      next.cuisine,
      next.diet_type,
      next.cooking_time,
      next.preparation_time,
      next.servings,
      id
    );

    return this.findById(id);
  },

  updateImagePath(id, imagePath) {
    const db = getDb();
    db.prepare('UPDATE recipes SET image_path = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
      imagePath,
      id
    );
    return this.findById(id);
  },

  delete(id) {
    const db = getDb();
    const result = db.prepare('DELETE FROM recipes WHERE id = ?').run(id);
    return result.changes > 0;
  },

  /**
   * Iterator for streaming export without loading all recipes into memory at once.
   */
  iterateAllForExport() {
    const db = getDb();
    return db
      .prepare(
        `SELECT r.id AS recipeId, r.title, r.description, r.cuisine, r.diet_type AS dietType,
                r.cooking_time AS cookingTime, r.preparation_time AS preparationTime, r.servings,
                u.name AS authorName,
                COALESCE(ROUND(AVG(rt.rating), 2), 0) AS rating
         FROM recipes r
         INNER JOIN users u ON r.user_id = u.id
         LEFT JOIN ratings rt ON rt.recipe_id = r.id
         GROUP BY r.id
         ORDER BY r.id ASC`
      )
      .iterate();
  }
};

module.exports = RecipeModel;
