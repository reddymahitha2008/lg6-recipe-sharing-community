# Evaluation Checklist (LG-6)

| Criterion | Status | Evidence / Verification |
|---|---|---|
| Phase 1 SQLite application starts & runs independently | Done | `src/phase1-sqlite/server.js`, `npm run test:sqlite` (9/9 passed) |
| Phase 2 MongoDB application starts & runs independently | Done | `src/phase2-mongodb/server.js`, `npm run test:mongo` (5/5 passed) |
| All 7 core resources have full CRUD | Done | Users, Recipes, Ingredients, Recipe Ingredients, Steps, Ratings, Collections |
| Normalized SQLite tables with FK, CHECK, UNIQUE & indexes | Done | 8 tables in `src/phase1-sqlite/database/schema.sql`, `PRAGMA foreign_keys = ON` |
| At least 2 SQLite JOIN endpoints | Done | `/recipes/:id/details`, `/recipes/:id/ingredients`, `/users/:id/recipes`, `/collections/:id/recipes` |
| Parameterized SQL queries exclusively | Done | All models in `src/phase1-sqlite/models/` use `?` placeholders |
| bcrypt password hashing & JWT auth (no plaintext / hashes returned) | Done | `authService.js` & `auth.js` in both phases |
| Public registration restricted to `cook`; protected admin seed | Done | `authValidator.js`, `seed.js` in both phases |
| Three roles (`admin`, `moderator`, `cook`) & ownership checks | Done | Enforced across routes & controllers, tested in both suites |
| Centralized error handling & async file logging | Done | `errorHandler.js`, `src/shared/utils/logger.js` → `logs/app.log`, `logs/error.log` |
| Recipe image upload/get/delete via Multer + `fs/promises` | Done | Tested upload, retrieval, invalid MIME rejection (400), and deletion |
| JSONL export via Readable → Transform → Writable + `pipeline()` | Done | `exportService.js` + `GET /recipes/export` verified in both phases |
| Ingredient unit conversion with density-aware volume handling | Done | `unitConverter.js` converts `kg`/`ml`(with density) and skips `piece` |
| MongoDB schemas with validation, refs, indexes & `populate()` | Done | `src/phase2-mongodb/models/*.js` verified in `phase2-mongodb.test.js` |
| Advanced search, filtering, sorting & pagination | Done | Case-insensitive `title`/`ingredient`, `cuisine`, `dietType`, `maxCookingTime`, `sort`, `page`, `limit` |
| NoSQL injection protection, ObjectId validation, mass-assignment guard | Done | `sanitize.js`, `isMongoId()` validators, explicit field picking |
| Complete Postman collection & environment | Done | `postman/LG6_Recipe_Sharing_Community.postman_collection.json` (15 folders) |
| Documentation & Team Ownership | Done | `README.md`, `docs/*.md` |
| Git tags `v1-sqlite` and `v2-mongodb` | Done | Both annotated tags created at respective phase commits |
| Live local MongoDB server running on `127.0.0.1:27017` | Pending (external env) | `mongod` not installed/running on host; tests verified via `mongodb-memory-server` |
