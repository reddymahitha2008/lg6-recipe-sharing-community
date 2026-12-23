# Team Contributions & Resource Ownership (LG-6)

> Note: Each team member is responsible for reviewing, testing, and committing changes under their own GitHub account. For step-by-step code walkthroughs and viva prep for every member, see [MEMBER_VIVA_GUIDE.md](MEMBER_VIVA_GUIDE.md).

| # | Team Member | Assigned Resources / Modules | Key Files (Phase 1 & Phase 2) |
|---|---|---|---|
| 1 | **Leela Syamala** | Authentication, Users, JWT & Security (Modules 4, 5, 10) | `authService.js`, `authController.js`, `userController.js`, `middleware/auth.js`, `middleware/sanitize.js`, `validators/authValidator.js`, `validators/userValidator.js` |
| 2 | **Mahitha** | Recipes, Recipe CRUD, Search & Filtering (Modules 1, 3, 9) | `recipeModel.js`, `models/Recipe.js`, `recipeController.js`, `recipeRoutes.js`, `validators/recipeValidator.js` |
| 3 | **Rohit Reddy** | Ingredients, Recipe Ingredients, DB Schema & Relationships (Modules 2, 3, 8) | `database/schema.sql`, `database/connection.js`, `ingredientModel.js`, `recipeIngredientModel.js`, `models/Ingredient.js`, `models/RecipeIngredient.js`, `ingredientController.js` |
| 4 | **V. Yashwanth Reddy** | Steps, Recipe Image Upload & Async File Handling (Modules 3, 6) | `stepModel.js`, `models/Step.js`, `stepController.js`, `stepRoutes.js`, `middleware/upload.js`, image handlers in `recipeController.js` |
| 5 | **Akhilesh** | Ratings, Collections & Saved Recipes (Modules 2, 3, 8) | `ratingModel.js`, `collectionModel.js`, `collectionRecipeModel.js`, `models/Rating.js`, `models/Collection.js`, `ratingController.js`, `collectionController.js` |
| 6 | **Sri Hari** | JSONL Streaming Export, Unit Conversion, Testing & Documentation (Module 7 & QA) | `exportService.js`, `shared/utils/unitConverter.js`, `shared/utils/logger.js`, `tests/*.test.js`, `postman/*`, `README.md`, `docs/*` |
