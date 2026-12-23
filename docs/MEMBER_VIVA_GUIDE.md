# LG-6 Recipe Sharing Community — Complete Member-by-Member Guide & Viva Prep

This guide explains the **whole project** and each of the **6 team members' exact contribution**, step by step, with the files they own, how their code works, and likely evaluation questions with clear answers.

---

## Part 1: Whole Project Overview (Every Member Must Know This)

### What is this project?
**LG-6: Recipe Sharing Community** is a pure backend REST API built with **Node.js** and **Express.js** where:
- **Cooks** can register, log in, publish recipes, add ingredients & cooking steps, upload recipe images, rate recipes, and save recipes into collections.
- **Moderators** can manage master ingredients and remove inappropriate recipes/content.
- **Administrators** manage all users, roles, and platform data.

### Two Independent Phases
Both phases implement the **exact same REST API contract** inside one repository:
1. **Phase 1 — SQLite (`src/phase1-sqlite/`, Git tag: `v1-sqlite`)**: Modules 1–7 using `better-sqlite3` with normalized relational tables, foreign keys, CHECK/UNIQUE constraints, parameterized SQL, Multer image uploads, and JSONL streaming export.
2. **Phase 2 — MongoDB (`src/phase2-mongodb/`, Git tag: `v2-mongodb`)**: Modules 8–10 using `mongoose` connected to MongoDB Atlas (`.env` `MONGO_URI`), schema validations, references + `populate()`, aggregation-based average ratings, advanced search/filter/sort/pagination, NoSQL injection sanitization, and ObjectId validation.
3. **Shared Utilities (`src/shared/utils/`)**: `response.js`, `errors.js`, `logger.js`, and `unitConverter.js` reused cleanly by both phases.

### How a Request Flows Through the Project
Every HTTP request follows the exact same layered flow:

```text
Client (Postman)
   ↓
server.js (starts server & connects DB)
   ↓
app.js (CORS, JSON parser, [NoSQL sanitizer in Phase 2], morgan requestLogger)
   ↓
routes/*.js (matches URL & HTTP method)
   ↓
middleware/auth.js (authenticateToken → authorizeRoles)   [protected routes]
   ↓
validators/*.js (express-validator rules → validate.js)   [input validation]
   ↓
controllers/*.js (business logic, ownership check, status codes)
   ↓
services/*.js (authService, exportService)                [where needed]
   ↓
models/*.js (parameterized SQLite or Mongoose schemas)
   ↓
Database (SQLite file or MongoDB Atlas)
   ↓
response.js (standard { success, message, data })
   OR
errorHandler.js (catches errors, logs to logs/error.log, returns clean JSON)
```

### Standard JSON Response Format
- **Success**: `{ "success": true, "message": "...", "data": {} }`
- **Error**: `{ "success": false, "message": "...", "errors": [] }`

### How Credentials & Database Connection Are Managed
- Sensitive values (`MONGO_URI`, `JWT_SECRET`, `ADMIN_PASSWORD`, `PORT`) live in `.env` (never committed; listed in `.gitignore`).
- `.env.example` provides a safe template without secrets.
- `config/env.js` loads `.env` using `dotenv`.
- **Phase 1 SQLite**: `src/phase1-sqlite/database/connection.js` opens the DB, runs `PRAGMA foreign_keys = ON;`, and executes `schema.sql`.
- **Phase 2 MongoDB**: `src/phase2-mongodb/database/connection.js` calls `mongoose.connect(config.mongoUri)`.

### Key Commands
```bash
npm run seed:sqlite      # Seed admin + default ingredients in SQLite
npm run start:sqlite     # Start Phase 1 on http://localhost:5000
npm run seed:mongo       # Seed admin + default ingredients in MongoDB Atlas
npm run start:mongo      # Start Phase 2 on http://localhost:5000
npm test                 # Run all 14 automated tests (Phase 1 + Phase 2)
```

---

## Part 2: Individual Member Contributions (Step by Step)

---

### Member 1 — Leela Syamala
**Owned Modules**: Module 4 (Authentication), Module 5 (Authorization & Security Middleware), Module 10 (Secure MongoDB APIs)  
**Owned Resources**: Authentication (`/auth`), Users (`/users`), JWT & Role Security

#### Files to Open & Show in Evaluation
- **Phase 1 (SQLite)**:
  - `src/phase1-sqlite/services/authService.js`
  - `src/phase1-sqlite/controllers/authController.js`
  - `src/phase1-sqlite/controllers/userController.js`
  - `src/phase1-sqlite/middleware/auth.js`
  - `src/phase1-sqlite/routes/authRoutes.js` & `userRoutes.js`
  - `src/phase1-sqlite/validators/authValidator.js` & `userValidator.js`
  - `src/phase1-sqlite/models/userModel.js`
- **Phase 2 (MongoDB)**:
  - `src/phase2-mongodb/models/User.js`
  - `src/phase2-mongodb/services/authService.js`
  - `src/phase2-mongodb/controllers/authController.js`
  - `src/phase2-mongodb/controllers/userController.js`
  - `src/phase2-mongodb/middleware/auth.js`
  - `src/phase2-mongodb/middleware/sanitize.js`
  - `src/phase2-mongodb/validators/authValidator.js` & `userValidator.js`

#### Step-by-Step How Your Code Works
1. **Registration (`POST /auth/register`)**:
   - `authValidator.js` checks `name`, `email`, `password` (min 6 chars), and **rejects any `role` other than `cook`** so no one can self-register as admin/moderator.
   - `authService.register()` checks if the email already exists (`409 Conflict`).
   - Hashes the password with `bcrypt.hash(password, 10)` (salted one-way hash; plaintext is never stored).
   - Inserts user into SQLite (`password_hash`) or MongoDB (`password`, marked `select: false` so it is never returned).
   - Signs and returns a JWT containing `{ userId, role }` with expiration (`JWT_EXPIRES_IN`).
2. **Login (`POST /auth/login`)**:
   - Fetches user **including** password hash (`.select('+password')` in MongoDB).
   - Compares plaintext input to stored hash using `bcrypt.compare()`.
   - If invalid → returns `401 Invalid email or password`.
   - If valid → strips password hash and returns `{ user, token }`.
3. **Authentication Middleware (`authenticateToken`)**:
   - Reads `Authorization: Bearer <token>` header.
   - Missing token → `401`.
   - Calls `jwt.verify(token, config.jwtSecret)` (handles expired & tampered tokens with `401`).
   - Looks up the user in the DB and attaches them to `req.user` (without password).
4. **Authorization Middleware (`authorizeRoles(...allowedRoles)`)**:
   - Checks if `req.user.role` is in `allowedRoles`; otherwise returns `403 Forbidden`.
5. **User CRUD & Protection (`/users`)**:
   - `GET /users` → `admin` only.
   - `GET /users/:id` → `admin`, `moderator`, or self.
   - `PUT /users/:id` → **explicit field picking** (`name`, `email`, and `role` only if `admin`) prevents **mass assignment** and stops users from promoting themselves.
   - `DELETE /users/:id` → `admin` or self (`204 No Content`). Moderators cannot touch admin accounts.
6. **NoSQL Injection Protection (`middleware/sanitize.js`)**:
   - Recursively removes object keys starting with `$` or containing `.` from `req.body`, `req.query`, and `req.params` (blocks attacks like `{ email: { "$ne": "" } }`).
7. **Initial Admin Creation**:
   - Done securely via `seed.js` reading `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`, not via public signup.

#### Endpoints You Demo
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `GET /users`, `GET /users/:id`, `PUT /users/:id`, `DELETE /users/:id`, `GET /users/:id/recipes`

#### Likely Viva Questions & Short Answers
- *Why bcrypt instead of plain text or MD5?* → bcrypt is intentionally slow and adds a random salt per password, protecting against rainbow-table and brute-force attacks.
- *Difference between authentication and authorization?* → Authentication (`authenticateToken`, `401`) verifies **who you are**; authorization (`authorizeRoles` + ownership checks, `403`) verifies **what you are allowed to do**.
- *How do you prevent password leaks?* → Password column is never selected in queries; in Mongoose `select: false` hides it by default.
- *How do you stop privilege escalation?* → Public signup only allows `cook`, `PUT /users/:id` ignores `role` unless caller is `admin`, and moderators cannot modify admin accounts.

---

### Member 2 — Mahitha
**Owned Modules**: Module 1 (Express Structure), Module 3 (Recipe CRUD), Module 9 (Advanced Recipe Search)  
**Owned Resources**: Recipes (`/recipes`)

#### Files to Open & Show in Evaluation
- **Phase 1 (SQLite)**:
  - `src/phase1-sqlite/app.js` & `server.js`
  - `src/phase1-sqlite/models/recipeModel.js`
  - `src/phase1-sqlite/controllers/recipeController.js`
  - `src/phase1-sqlite/routes/recipeRoutes.js`
  - `src/phase1-sqlite/validators/recipeValidator.js`
- **Phase 2 (MongoDB)**:
  - `src/phase2-mongodb/app.js` & `server.js`
  - `src/phase2-mongodb/models/Recipe.js`
  - `src/phase2-mongodb/controllers/recipeController.js`
  - `src/phase2-mongodb/routes/recipeRoutes.js`
  - `src/phase2-mongodb/validators/recipeValidator.js`

#### Step-by-Step How Your Code Works
1. **Express Modular Architecture (`app.js` & `server.js`)**:
   - `app.js` registers middleware (`cors`, `express.json`, `requestLogger`), mounts every resource router (`/auth`, `/users`, `/recipes`, etc.), and attaches `notFoundHandler` + `errorHandler` last.
   - `server.js` connects the database and calls `app.listen(port)` with graceful `SIGINT`/`SIGTERM` shutdown.
2. **Recipe Schema & Validation**:
   - Fields: `title`, `description`, `cuisine`, `dietType` (enum of 9 valid diets), `cookingTime` (`> 0`), `preparationTime` (`>= 0`), `servings` (`> 0`), `image`, `author` (User ref), `ingredients`, `steps`, `averageRating`, `ratingCount`.
   - Phase 2 adds database **indexes** on `title`, `cuisine`, `dietType`, `cookingTime`, `{ averageRating: -1, createdAt: -1 }`, and `author`.
3. **Recipe CRUD + Ownership Enforcement**:
   - `POST /recipes`: Requires JWT; sets owner from `req.user` (never trusts a userId from the client body).
   - `PUT /recipes/:id` & `DELETE /recipes/:id`: Allowed only for the **recipe owner**, `moderator`, or `admin` (`403` otherwise).
   - `DELETE /recipes/:id` also cleans up the uploaded image file and related `RecipeIngredient`, `Step`, and `Rating` records.
4. **Full Recipe Details (JOIN / `populate()`)**:
   - `GET /recipes/:id/details` returns the recipe together with its author, ingredients, ordered steps, and ratings.
   - In Phase 1, uses SQL `INNER JOIN` / `LEFT JOIN` with `AVG(rt.rating)`.
   - In Phase 2, uses Mongoose `.populate()` across `author`, nested `ingredients.ingredient`, and sorted `steps`.
5. **Advanced Search, Filtering, Sorting & Pagination (`GET /recipes`)**:
   - `title` → case-insensitive substring match (`escapeRegex` + `$options: 'i'` in MongoDB; `LOWER(r.title) LIKE LOWER(?)` in SQLite).
   - `ingredient` → finds matching ingredients, resolves linked recipes, and combines with other filters.
   - `cuisine` & `dietType` → case-insensitive exact filter.
   - `maxCookingTime` → `cookingTime <= value`.
   - `sort` → `rating` (`averageRating DESC`) or `newest` (`createdAt DESC`). Invalid sort values return `400`.
   - `page` & `limit` → computes `skip` / `OFFSET` and returns `{ recipes, pagination: { currentPage, totalPages, totalRecipes, limit } }`.

#### Endpoints You Demo
- `POST /recipes`, `GET /recipes`, `GET /recipes/:id`, `GET /recipes/:id/details`, `PUT /recipes/:id`, `DELETE /recipes/:id`
- `GET /recipes?title=biryani`, `GET /recipes?ingredient=rice`, `GET /recipes?cuisine=Indian&dietType=Vegetarian&maxCookingTime=60&sort=rating&page=1&limit=10`

#### Likely Viva Questions & Short Answers
- *How do you make search safe from regex or SQL injection?* → SQLite uses `?` parameterized queries; MongoDB escapes regex metacharacters with `escapeRegex()` and validates query params with `express-validator`.
- *How does pagination work?* → `skip = (page - 1) * limit`, runs `find().skip(skip).limit(limit)` and `countDocuments(filter)` in parallel with `Promise.all()`.
- *Why separate `app.js` and `server.js`?* → So automated tests (`supertest`) can import `app` without binding a real network port.

---

### Member 3 — Rohit Reddy
**Owned Modules**: Module 2 (SQLite Database Schema & Relationships), Module 3 (Ingredients & Recipe Ingredients CRUD), Module 8 (MongoDB Connection & Relationship Modeling)  
**Owned Resources**: Ingredients (`/ingredients`), Recipe Ingredients (`/recipes/:id/ingredients`, `/recipe-ingredients/:id`)

#### Files to Open & Show in Evaluation
- **Phase 1 (SQLite)**:
  - `src/phase1-sqlite/database/schema.sql`
  - `src/phase1-sqlite/database/connection.js`
  - `src/phase1-sqlite/database/seed.js`
  - `src/phase1-sqlite/models/ingredientModel.js`
  - `src/phase1-sqlite/models/recipeIngredientModel.js`
  - `src/phase1-sqlite/controllers/ingredientController.js`
  - `src/phase1-sqlite/routes/ingredientRoutes.js` & `recipeIngredientRoutes.js`
  - `src/phase1-sqlite/validators/ingredientValidator.js`
- **Phase 2 (MongoDB)**:
  - `src/phase2-mongodb/database/connection.js`
  - `src/phase2-mongodb/database/seed.js`
  - `src/phase2-mongodb/models/Ingredient.js`
  - `src/phase2-mongodb/models/RecipeIngredient.js`
  - `src/phase2-mongodb/controllers/ingredientController.js`
  - `src/phase2-mongodb/routes/ingredientRoutes.js` & `recipeIngredientRoutes.js`
  - `src/phase2-mongodb/validators/ingredientValidator.js`

#### Step-by-Step How Your Code Works
1. **Normalized SQLite Schema (`schema.sql`)**:
   - Defines **8 tables**: `users`, `recipes`, `ingredients`, `recipe_ingredients`, `steps`, `ratings`, `collections`, `collection_recipes`.
   - Enforces `PRIMARY KEY`, `FOREIGN KEY` (`PRAGMA foreign_keys = ON;`), `NOT NULL`, `UNIQUE`, `CHECK` constraints (e.g., `rating BETWEEN 1 AND 5`, `cooking_time > 0`, `density > 0`), and indexes.
   - Uses `ON DELETE CASCADE` for owned child rows and `ON DELETE RESTRICT` on `recipe_ingredients.ingredient_id` so ingredients still in use cannot be silently broken.
2. **Many-to-Many Relationship**:
   - One Recipe has many Ingredients; one Ingredient appears in many Recipes.
   - Modeled through the junction table/collection `recipe_ingredients` / `RecipeIngredient` storing `quantity` and `unit`, with a **compound unique constraint** on `(recipe_id, ingredient_id)`.
3. **Database Connections**:
   - Phase 1: singleton `getDb()` enables WAL mode (for disk DBs), enables foreign keys, and auto-applies `schema.sql`.
   - Phase 2: `connectMongo()` connects Mongoose to `config.mongoUri` (supports both local MongoDB and MongoDB Atlas).
4. **Master Ingredients CRUD (`/ingredients`)**:
   - `GET /ingredients` & `GET /ingredients/:id` are public.
   - `POST` / `PUT` require `admin` or `moderator` (`403` for cooks).
   - `DELETE` requires `admin` only and blocks deletion if referenced by any recipe.
   - Stores optional `density` (g/ml) used by Member 6's unit converter for volume-to-mass conversion.
5. **Recipe Ingredients CRUD**:
   - `POST /recipes/:id/ingredients` links an ingredient to a recipe with `quantity` and `unit` (owner, `moderator`, or `admin`). In MongoDB, also pushes the link ID to `Recipe.ingredients` using `$addToSet`.
   - `GET /recipes/:id/ingredients` uses a SQL `INNER JOIN` (Phase 1) or `.populate('ingredient')` (Phase 2).
   - `PUT /recipe-ingredients/:id` & `DELETE /recipe-ingredients/:id` verify recipe ownership (and `$pull` from `Recipe.ingredients` in MongoDB).

#### Endpoints You Demo
- `POST /ingredients`, `GET /ingredients`, `GET /ingredients/:id`, `PUT /ingredients/:id`, `DELETE /ingredients/:id`
- `POST /recipes/:id/ingredients`, `GET /recipes/:id/ingredients`, `PUT /recipe-ingredients/:id`, `DELETE /recipe-ingredients/:id`

#### Likely Viva Questions & Short Answers
- *Why use a junction table (`recipe_ingredients`) instead of storing ingredients as text?* → Normalization avoids duplicate ingredient names, supports accurate searching by ingredient, enforces uniqueness per recipe, and attaches `quantity`/`unit` cleanly.
- *Why is `PRAGMA foreign_keys = ON` important?* → SQLite disables foreign key enforcement by default on every connection; enabling it guarantees referential integrity.
- *Why did you store `nameLower` on the MongoDB `Ingredient` model?* → A `pre('save')` hook keeps a lowercase copy with a unique index so `"Salt"` and `"salt"` are treated as duplicates.

---

### Member 4 — V. Yashwanth Reddy
**Owned Modules**: Module 3 (Steps CRUD), Module 6 (File Handling & Recipe Image Upload)  
**Owned Resources**: Steps (`/recipes/:id/steps`, `/steps/:id`), Recipe Images (`/recipes/:id/image`)

#### Files to Open & Show in Evaluation
- **Phase 1 (SQLite)**:
  - `src/phase1-sqlite/models/stepModel.js`
  - `src/phase1-sqlite/controllers/stepController.js`
  - `src/phase1-sqlite/routes/stepRoutes.js`
  - `src/phase1-sqlite/validators/stepValidator.js`
  - `src/phase1-sqlite/middleware/upload.js`
  - Image handlers (`uploadImage`, `getImage`, `deleteImage`) in `src/phase1-sqlite/controllers/recipeController.js`
- **Phase 2 (MongoDB)**:
  - `src/phase2-mongodb/models/Step.js`
  - `src/phase2-mongodb/controllers/stepController.js`
  - `src/phase2-mongodb/routes/stepRoutes.js`
  - `src/phase2-mongodb/validators/stepValidator.js`
  - `src/phase2-mongodb/middleware/upload.js`
  - Image handlers in `src/phase2-mongodb/controllers/recipeController.js`

#### Step-by-Step How Your Code Works
1. **Steps CRUD**:
   - Each step has `recipe`, `stepNumber` (`>= 1`), `instruction`, and `duration` (`>= 0` minutes).
   - Compound unique constraint on `(recipe_id, step_number)` prevents duplicate step numbers within the same recipe (`409`).
   - `GET /recipes/:id/steps` returns steps ordered by `stepNumber ASC`.
   - Create / update / delete verify that caller is the **recipe owner**, `moderator`, or `admin`.
   - In MongoDB, creating/deleting a step keeps `Recipe.steps` in sync using `$addToSet` and `$pull`.
2. **Multer Disk Upload Middleware (`middleware/upload.js`)**:
   - Creates `uploads/recipes/` asynchronously using `fs/promises.mkdir(..., { recursive: true })`.
   - Generates safe, unique filenames: `recipe-<id>-<timestamp>-<randomHex><ext>` (prevents overwrites & path traversal).
   - `fileFilter` validates MIME types strictly (`image/jpeg`, `image/jpg`, `image/png`, `image/webp`, `image/gif`). Invalid types fail with `400`.
   - Enforces a **5 MB file size limit** (`limits.fileSize`).
3. **Async Image Lifecycle (`fs/promises`, zero blocking FS calls in handlers)**:
   - `POST /recipes/:id/image`: Checks recipe existence and ownership first (if unauthorized or recipe missing, deletes the temp uploaded file immediately with `safeUnlink()`). If replacing an existing image, deletes the old file asynchronously, then saves the new relative path in the DB.
   - `GET /recipes/:id/image`: Checks file existence with `await fs.access(absPath)` and sends it with `res.sendFile(absPath)`.
   - `DELETE /recipes/:id/image`: Verifies ownership, deletes the file with `await fs.unlink()`, and resets the DB image path to `null`.

#### Endpoints You Demo
- `POST /recipes/:id/steps`, `GET /recipes/:id/steps`, `GET /steps/:id`, `PUT /steps/:id`, `DELETE /steps/:id`
- `POST /recipes/:id/image`, `GET /recipes/:id/image`, `DELETE /recipes/:id/image`

#### Likely Viva Questions & Short Answers
- *Why use `fs/promises` instead of `fs.unlinkSync`?* → Synchronous FS calls block the Node.js event loop and hurt concurrency for all users.
- *What happens if someone uploads a `.txt` or 10 MB file?* → Multer rejects it before saving (`400`), and `errorHandler` formats a clean error message.
- *Why store only the file path in the DB instead of the image binary?* → Databases stay small and fast; files on disk can be streamed/served efficiently.

---

### Member 5 — Akhilesh
**Owned Modules**: Module 2 & 3 (Ratings & Collections CRUD), Module 8 (MongoDB Aggregation for Average Ratings)  
**Owned Resources**: Ratings (`/recipes/:id/ratings`, `/ratings/:id`), Collections (`/collections`, `/collections/:id/recipes`)

#### Files to Open & Show in Evaluation
- **Phase 1 (SQLite)**:
  - `src/phase1-sqlite/models/ratingModel.js`
  - `src/phase1-sqlite/models/collectionModel.js`
  - `src/phase1-sqlite/models/collectionRecipeModel.js`
  - `src/phase1-sqlite/controllers/ratingController.js` & `collectionController.js`
  - `src/phase1-sqlite/routes/ratingRoutes.js` & `collectionRoutes.js`
  - `src/phase1-sqlite/validators/ratingValidator.js` & `collectionValidator.js`
- **Phase 2 (MongoDB)**:
  - `src/phase2-mongodb/models/Rating.js` & `Collection.js`
  - `src/phase2-mongodb/controllers/ratingController.js` & `collectionController.js`
  - `src/phase2-mongodb/routes/ratingRoutes.js` & `collectionRoutes.js`
  - `src/phase2-mongodb/validators/ratingValidator.js` & `collectionValidator.js`

#### Step-by-Step How Your Code Works
1. **Ratings CRUD**:
   - `rating` is validated to be an integer between **1 and 5** (both in `express-validator` and DB `CHECK`/Mongoose schema `min`/`max`).
   - **Unique constraint** on `(user, recipe)` ensures one rating per user per recipe; duplicates return `409 Conflict`.
   - `PUT /ratings/:id` & `DELETE /ratings/:id` allow only the **rating owner**, `moderator`, or `admin`.
2. **Average Rating Calculation**:
   - **Phase 1 (SQLite)**: Computed dynamically via `LEFT JOIN ratings` and `COALESCE(ROUND(AVG(rt.rating), 2), 0)`.
   - **Phase 2 (MongoDB)**: `recalculateRecipeRating(recipeId)` runs a MongoDB **aggregation pipeline** (`$match` → `$group` with `$avg` & `$sum`) whenever a rating is created, updated, or deleted, keeping `Recipe.averageRating` & `Recipe.ratingCount` fast and indexed for `?sort=rating`.
3. **Collections CRUD & Saved Recipes**:
   - All `/collections` routes require JWT (`router.use(authenticateToken)`).
   - Compound unique constraint on `(user, name)` prevents duplicate collection names for the same user.
   - Cooks only see and modify **their own** collections; admins/moderators can view all; admins can modify/delete any.
   - **Phase 1**: Uses many-to-many junction table `collection_recipes` (`GET /collections/:id/recipes` uses a SQL `JOIN`).
   - **Phase 2**: Stores `recipes: [ObjectId]` references on `Collection` and uses `.populate()` to return saved recipes.
   - `POST /collections/:id/recipes` prevents saving the same recipe twice (`409`). `DELETE /collections/:id/recipes/:recipeId` removes it (`204`).

#### Endpoints You Demo
- `POST /recipes/:id/ratings`, `GET /recipes/:id/ratings`, `GET /ratings/:id`, `PUT /ratings/:id`, `DELETE /ratings/:id`
- `POST /collections`, `GET /collections`, `GET /collections/:id`, `PUT /collections/:id`, `DELETE /collections/:id`
- `POST /collections/:id/recipes`, `GET /collections/:id/recipes`, `DELETE /collections/:id/recipes/:recipeId`

#### Likely Viva Questions & Short Answers
- *How do you prevent a user from rating the same recipe twice?* → A unique composite index on `(user, recipe)` at the database level enforces it even under concurrent requests, returning `409`.
- *Why store `averageRating` on the MongoDB `Recipe` document?* → So `GET /recipes?sort=rating` can sort directly using an index without aggregating every recipe on every search.
- *What's the difference between Phase 1 and Phase 2 for collections?* → SQLite uses a separate `collection_recipes` junction table (3NF); MongoDB embeds an array of `Recipe` `ObjectId` references on the `Collection` document and calls `.populate()`.

---

### Member 6 — Sri Hari
**Owned Modules**: Module 7 (JSONL Streaming Export & Unit Conversion), Error Handling & Async Logging, Automated Testing, Postman & Documentation  
**Owned Resources**: Export (`/recipes/export`), Logging, Unit Converter, Tests, Postman, Docs

#### Files to Open & Show in Evaluation
- **Streaming & Conversion**:
  - `src/phase1-sqlite/services/exportService.js`
  - `src/phase2-mongodb/services/exportService.js`
  - `src/shared/utils/unitConverter.js`
- **Logging, Responses & Centralized Errors**:
  - `src/shared/utils/logger.js`
  - `src/shared/utils/errors.js`
  - `src/shared/utils/response.js`
  - `src/phase1-sqlite/middleware/requestLogger.js` & `errorHandler.js`
  - `src/phase2-mongodb/middleware/requestLogger.js` & `errorHandler.js`
- **Testing & Docs**:
  - `tests/phase1-sqlite.test.js` & `tests/phase2-mongodb.test.js`
  - `postman/LG6_Recipe_Sharing_Community.postman_collection.json`
  - `postman/LG6_Local.postman_environment.json`
  - `README.md` & `docs/*.md`

#### Step-by-Step How Your Code Works
1. **Memory-Efficient JSONL Streaming (`GET /recipes/export`)**:
   - **Never** loads all recipes into memory at once.
   - **Phase 1**: Wraps `better-sqlite3`'s lazy `statement.iterate()` cursor in a Node.js `Readable` stream (`objectMode: true`).
   - **Phase 2**: Uses Mongoose's `.cursor()` directly as a `Readable` stream.
   - Pipes each recipe through a `Transform` stream (`createRecipeJsonlTransformStream`) that validates the row, logs malformed rows without crashing, attaches ingredients & steps, converts quantities to grams, and emits `JSON.stringify(line) + '\n'`.
   - Connects `Readable → Transform → Writable` (`res` or file stream) using `await pipeline(...)` from `stream/promises` for automatic backpressure and error handling.
2. **Density-Aware Unit Conversion (`unitConverter.js`)**:
   - Direct mass units: `kg` (×1000), `g` (×1), `mg` (×0.001), `lb`/`lbs` (×453.59237), `oz` (×28.349523125).
   - Volume units (`ml`, `l`/`liter`/`litre`): converted **only if** the ingredient has a valid positive `density` (g/ml) — never assumes all liquids equal water.
   - Non-convertible units (e.g., `piece`): keeps original values, sets `quantityInGrams: null`, `conversionSkipped: true`, and adds `conversionNote`.
3. **Centralized Error Handling & Async Logging**:
   - `logger.js` writes timestamped lines asynchronously via `fs/promises.appendFile()` to `logs/app.log` and `logs/error.log`.
   - `errorHandler.js` translates Multer, SQLite constraint, Mongoose `CastError`/`ValidationError`/duplicate-key (`11000`), and JSON syntax errors into clean HTTP status codes without leaking stack traces or secrets.
4. **Automated Tests & Postman Suite**:
   - `npm test` runs **14 integration tests** across Phase 1 (in-memory SQLite) and Phase 2 (`mongodb-memory-server`), all passing.
   - Postman collection has **15 organized folders** with automated status-code and JSON-envelope assertions.

#### Endpoints & Artifacts You Demo
- `GET /recipes/export`
- `logs/app.log` and `logs/error.log`
- `npm test` output (14/14 passing)
- Postman collection import & run

#### Likely Viva Questions & Short Answers
- *Why use streams and `pipeline()` instead of `res.json(allRecipes)`?* → Streams process one recipe at a time with constant memory usage, and `pipeline()` handles backpressure and cleans up streams automatically if an error occurs.
- *Why not convert `ml` to `g` as 1:1?* → Different ingredients have different densities (e.g., olive oil is `0.915 g/ml`, milk is `1.03 g/ml`), so assuming 1:1 produces wrong nutrition/weight data.
- *Why JSONL instead of a single JSON array?* → JSON Lines has one independent JSON object per line, so consumers can stream-parse huge exports line by line.

---

## Part 3: Quick Evaluation Checklist for Demo Day
1. Make sure `.env` is configured and **do not** share your real database password on screen.
2. Start Phase 2 with `npm run start:mongo` (or Phase 1 with `npm run start:sqlite`).
3. Verify `GET http://localhost:5000/health`.
4. Open your assigned files from Part 2 before your turn.
5. Be ready to state clearly in one sentence: *"I am [Name]. My contribution was [Modules / Resources], implemented in [files], and I can walk through how [key feature] works."*
