# Database Design (Phase 1: SQLite & Phase 2: MongoDB)

## Phase 1: Normalized SQLite Schema (`src/phase1-sqlite/database/schema.sql`)

Foreign key enforcement is explicitly enabled via `PRAGMA foreign_keys = ON;`. All queries use parameterized placeholders (`?`).

### Tables (8 total)
1. **`users`**: `id`, `name`, `email` (UNIQUE NOCASE), `password_hash`, `role` (`CHECK IN ('admin','moderator','cook')`), `created_at`, `updated_at`
2. **`recipes`**: `id`, `user_id` (FK → `users.id` ON DELETE CASCADE), `title`, `description`, `cuisine`, `diet_type` (CHECK enum), `cooking_time` (`> 0`), `preparation_time` (`>= 0`), `servings` (`> 0`), `image_path`, `created_at`, `updated_at`
3. **`ingredients`**: `id`, `name` (UNIQUE NOCASE), `default_unit`, `density` (`> 0` or NULL), `created_at`
4. **`recipe_ingredients`** (M:N junction): `id`, `recipe_id` (FK → `recipes.id` CASCADE), `ingredient_id` (FK → `ingredients.id` RESTRICT), `quantity` (`> 0`), `unit`, `UNIQUE(recipe_id, ingredient_id)`
5. **`steps`**: `id`, `recipe_id` (FK → `recipes.id` CASCADE), `step_number` (`> 0`), `instruction`, `duration` (`>= 0`), `UNIQUE(recipe_id, step_number)`
6. **`ratings`**: `id`, `user_id` (FK → `users.id` CASCADE), `recipe_id` (FK → `recipes.id` CASCADE), `rating` (`CHECK 1..5`), `review`, `UNIQUE(user_id, recipe_id)`
7. **`collections`**: `id`, `user_id` (FK → `users.id` CASCADE), `name`, `description`, `UNIQUE(user_id, name)`
8. **`collection_recipes`** (M:N junction): `id`, `collection_id` (FK → `collections.id` CASCADE), `recipe_id` (FK → `recipes.id` CASCADE), `added_at`, `UNIQUE(collection_id, recipe_id)`

### Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ RECIPES : "authors"
    USERS ||--o{ RATINGS : "submits"
    USERS ||--o{ COLLECTIONS : "owns"
    RECIPES ||--o{ RECIPE_INGREDIENTS : "contains"
    INGREDIENTS ||--o{ RECIPE_INGREDIENTS : "used_in"
    RECIPES ||--o{ STEPS : "has"
    RECIPES ||--o{ RATINGS : "receives"
    COLLECTIONS ||--o{ COLLECTION_RECIPES : "saves"
    RECIPES ||--o{ COLLECTION_RECIPES : "saved_in"
```

### JOIN Endpoints
- `GET /recipes/:id/details`: Joins `recipes` + `users` + `ratings` + `recipe_ingredients`/`ingredients` + `steps`.
- `GET /recipes/:id/ingredients`: Joins `recipe_ingredients` + `ingredients`.
- `GET /users/:id/recipes`: Joins `recipes` + `users` + `ratings`.
- `GET /collections/:id/recipes`: Joins `collection_recipes` + `recipes` + `users` + `ratings`.

---

## Phase 2: MongoDB / Mongoose Schemas (`src/phase2-mongodb/models/`)

Uses references + `populate()` for normalized relationships and maintains indexed `averageRating`/`ratingCount` fields on `Recipe` via MongoDB aggregation when ratings change.

| Model | Key Fields | Indexes & Constraints |
|---|---|---|
| `User` | `name`, `email`, `password` (`select: false`), `role` | `email` unique, enum `role` |
| `Recipe` | `title`, `description`, `cuisine`, `dietType`, `cookingTime`, `preparationTime`, `servings`, `image`, `author` (ref `User`), `ingredients` (ref `RecipeIngredient[]`), `steps` (ref `Step[]`), `averageRating`, `ratingCount` | Indexes on `title`, `cuisine`, `dietType`, `cookingTime`, `{ averageRating: -1, createdAt: -1 }`, `author` |
| `Ingredient` | `name`, `nameLower` (unique), `defaultUnit`, `density` | Unique `nameLower`, positive `density` validator |
| `RecipeIngredient` | `recipe` (ref), `ingredient` (ref), `quantity`, `unit` | Compound unique `{ recipe: 1, ingredient: 1 }` |
| `Step` | `recipe` (ref), `stepNumber`, `instruction`, `duration` | Compound unique `{ recipe: 1, stepNumber: 1 }` |
| `Rating` | `user` (ref), `recipe` (ref), `rating` (1–5), `review` | Compound unique `{ user: 1, recipe: 1 }`, index on `recipe` |
| `Collection` | `user` (ref), `name`, `description`, `recipes` (ref `Recipe[]`) | Compound unique `{ user: 1, name: 1 }` |
