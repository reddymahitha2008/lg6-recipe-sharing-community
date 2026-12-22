# Module 1–10 Implementation Mapping

| Module | Topic | Implementation Files |
|---|---|---|
| **Module 1** | Express App Structure | `src/phase1-sqlite/app.js`, `src/phase1-sqlite/server.js`, `src/phase1-sqlite/config/env.js`, `src/shared/utils/response.js`, `src/shared/utils/errors.js`, `src/phase1-sqlite/middleware/errorHandler.js` |
| **Module 2** | SQLite Database | `src/phase1-sqlite/database/schema.sql`, `src/phase1-sqlite/database/connection.js`, `src/phase1-sqlite/database/seed.js`, `src/phase1-sqlite/models/*.js` |
| **Module 3** | REST API & Full CRUD | `src/phase1-sqlite/routes/*.js`, `src/phase1-sqlite/controllers/*.js`, `src/phase1-sqlite/validators/*.js` |
| **Module 4** | Authentication | `src/phase1-sqlite/services/authService.js`, `src/phase1-sqlite/controllers/authController.js`, `src/phase1-sqlite/middleware/auth.js`, `src/phase1-sqlite/validators/authValidator.js` |
| **Module 5** | Authorization & Middleware | `src/phase1-sqlite/middleware/auth.js`, `src/phase1-sqlite/middleware/requestLogger.js`, `src/phase1-sqlite/middleware/errorHandler.js`, `src/shared/utils/logger.js` |
| **Module 6** | File Handling (Images) | `src/phase1-sqlite/middleware/upload.js`, `src/phase1-sqlite/controllers/recipeController.js` (`uploadImage`, `getImage`, `deleteImage`), `uploads/recipes/` |
| **Module 7** | Streaming & Transformation | `src/phase1-sqlite/services/exportService.js`, `src/shared/utils/unitConverter.js`, `GET /recipes/export` |
| **Module 8** | MongoDB & Mongoose | `src/phase2-mongodb/database/connection.js`, `src/phase2-mongodb/database/seed.js`, `src/phase2-mongodb/models/*.js` |
| **Module 9** | Advanced Recipe Search | `src/phase2-mongodb/controllers/recipeController.js` (`getRecipes`), `src/phase2-mongodb/validators/recipeValidator.js` |
| **Module 10** | Secure MongoDB APIs | `src/phase2-mongodb/middleware/auth.js`, `src/phase2-mongodb/middleware/sanitize.js`, `src/phase2-mongodb/middleware/errorHandler.js`, `src/phase2-mongodb/services/authService.js` |
