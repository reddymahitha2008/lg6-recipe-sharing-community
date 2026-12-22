# LG-6: Recipe Sharing Community REST API

A complete, modular, dual-phase backend REST API built with **Node.js**, **Express.js**, **SQLite (`better-sqlite3`)**, and **MongoDB (`mongoose`)**. Developed by Team **LG-6** strictly following Modules 1–10.

---

## 1. Team Members (LG-6)

| # | Member Name | Primary Ownership |
|---|---|---|
| 1 | **Leela Syamala** | Authentication, Users, JWT & Security Middleware |
| 2 | **Mahitha** | Recipes, Recipe CRUD, Search & Filtering |
| 3 | **Rohit Reddy** | Ingredients, Recipe Ingredients, DB Relationships |
| 4 | **V. Yashwanth Reddy** | Steps, Recipe Image Upload, Async File Handling |
| 5 | **Akhilesh** | Ratings, Collections, Saved Recipes |
| 6 | **Sri Hari** | JSONL Streaming Export, Unit Conversion, Testing & Docs |

See [docs/TEAM_CONTRIBUTIONS.md](docs/TEAM_CONTRIBUTIONS.md) for detailed ownership.

---

## 2. Features

- **Dual-Phase Architecture**: Independently runnable **Phase 1 (SQLite)** and **Phase 2 (MongoDB/Mongoose)** implementations sharing common response, error, logging, and unit-conversion utilities.
- **Complete CRUD** for all 7 core resources: Users, Recipes, Ingredients, Recipe Ingredients, Steps, Ratings, and Collections (plus junction tables `recipe_ingredients` and `collection_recipes`).
- **Authentication & RBAC**: `bcryptjs` password hashing, JWT tokens (with `userId` and `role`), token expiration, 3 roles (`admin`, `moderator`, `cook`), ownership checks, and protected seed scripts (public registration only allows `cook`).
- **Security Hardening**: Parameterized SQL queries (Phase 1), NoSQL injection sanitization middleware, MongoDB ObjectId validation, mass-assignment prevention (Phase 2), and consistent error responses with zero secret/stack leakage.
- **Async File Handling**: Multer disk uploads (`uploads/recipes/`) with MIME-type validation, 5 MB limit, safe unique filenames, and `fs/promises` async file cleanup on replace/delete.
- **Memory-Efficient JSONL Streaming Export (`GET /recipes/export`)**: Uses `Readable` → `Transform` → `Writable` streams joined via `stream/promises` `pipeline()`, converting ingredient quantities to grams (volume units `ml`/`l` only convert when a valid ingredient density is present).
- **Advanced Recipe Search (`GET /recipes`)**: Case-insensitive `title` & `ingredient` search, `cuisine`, `dietType`, `maxCookingTime`, `sort` (`rating` | `newest`), and `page` / `limit` pagination.
- **Structured Async Logging & Error Handling**: `morgan` request logs and centralized errors written asynchronously to `logs/app.log` and `logs/error.log`.

---

## 3. Technology Stack

- **Runtime & Framework**: Node.js (CommonJS), Express.js 4
- **Phase 1 DB**: SQLite (`better-sqlite3`) with foreign keys, CHECK/UNIQUE constraints, and indexes
- **Phase 2 DB**: MongoDB + Mongoose 8 (local MongoDB or MongoDB Atlas)
- **Auth & Security**: `bcryptjs`, `jsonwebtoken`, `cors`, custom NoSQL sanitizer
- **Validation**: `express-validator`
- **File Uploads & Streams**: `multer`, `fs/promises`, Node.js `stream` & `stream/promises`
- **Logging**: `morgan`, custom async file logger
- **Testing**: Node.js built-in test runner (`node --test`), `supertest`, `mongodb-memory-server`, Postman

---

## 4. Folder Structure

```text
BFD_Project/
├── src/
│   ├── phase1-sqlite/          # Modules 1-7 (Git tag: v1-sqlite)
│   │   ├── config/             # env.js
│   │   ├── controllers/        # Resource controllers
│   │   ├── database/           # connection.js, schema.sql, seed.js
│   │   ├── middleware/         # auth, errorHandler, requestLogger, upload
│   │   ├── models/             # Parameterized SQLite models
│   │   ├── routes/             # Express routers
│   │   ├── services/           # authService, exportService (JSONL streams)
│   │   ├── validators/         # express-validator schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── phase2-mongodb/         # Modules 8-10 (Git tag: v2-mongodb)
│   │   ├── config/             # env.js
│   │   ├── controllers/        # Async Mongoose controllers + search
│   │   ├── database/           # connection.js, seed.js
│   │   ├── middleware/         # auth, sanitize, errorHandler, requestLogger, upload
│   │   ├── models/             # Mongoose schemas & indexes
│   │   ├── routes/             # Express routers
│   │   ├── services/           # authService, exportService (cursor streams)
│   │   ├── validators/         # express-validator + ObjectId rules
│   │   ├── app.js
│   │   └── server.js
│   └── shared/
│       └── utils/              # response.js, errors.js, logger.js, unitConverter.js
├── uploads/                    # Uploaded recipe images
├── exports/                    # Generated JSONL exports
├── logs/                       # app.log & error.log
├── tests/                      # phase1-sqlite.test.js, phase2-mongodb.test.js
├── postman/                    # Postman collection & environment JSON
├── docs/                       # Detailed API, DB, module, team & rubric docs
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 5. Installation & Environment Setup

```bash
npm install
cp .env.example .env
```

Configure `.env` (never commit `.env` to Git):

| Variable | Description | Default / Example |
|---|---|---|
| `PORT` | HTTP server port | `5000` |
| `NODE_ENV` | Environment mode | `development` |
| `JWT_SECRET` | Secret key for signing JWTs | Strong random string (32+ chars) |
| `JWT_EXPIRES_IN` | Token expiration duration | `7d` |
| `SQLITE_DB_PATH` | Path to Phase 1 SQLite DB file | `./data/recipe_community.db` |
| `MONGO_URI` | Phase 2 MongoDB connection string | `mongodb://127.0.0.1:27017/recipe_sharing_community` |
| `ADMIN_NAME` | Seeded admin display name | `Platform Admin` |
| `ADMIN_EMAIL` | Seeded admin email | `admin@recipecommunity.local` |
| `ADMIN_PASSWORD` | Seeded admin password | Set in `.env` |

---

## 6. Running Phase 1 (SQLite)

```bash
# Seed initial admin user & sample ingredients
npm run seed:sqlite

# Start server (production / dev)
npm run start:sqlite
npm run dev:sqlite
```

Health check: `GET http://localhost:5000/health`

---

## 7. Running Phase 2 (MongoDB)

Ensure MongoDB is running locally (or set `MONGO_URI` to a MongoDB Atlas connection string in `.env`).

```bash
# Seed initial admin user & sample ingredients
npm run seed:mongo

# Start server (production / dev)
npm run start:mongo
npm run dev:mongo
```

---

## 8. Running Automated Tests

```bash
# Phase 1 (SQLite - in-memory DB)
npm run test:sqlite

# Phase 2 (MongoDB - uses MONGO_TEST_URI if set, else mongodb-memory-server)
npm run test:mongo

# Run both suites
npm test
```

---

## 9. Role Permissions Summary

| Capability | Admin | Moderator | Cook |
|---|:---:|:---:|:---:|
| Register publicly | No (seed only) | No (Admin promotes) | Yes |
| Manage all users & roles | Yes | No | Own profile only (no role change) |
| Create / view recipes | Yes | Yes | Yes |
| Update / delete any recipe | Yes | Yes | Own recipes only |
| Manage master ingredients | Yes | Create / Update | Read only |
| Add/edit/delete ingredients & steps on recipe | Yes | Yes | Own recipes only |
| Rate recipes & manage own ratings | Yes | Yes | Yes |
| Manage collections & save recipes | Yes | View | Own collections only |
| Upload / delete recipe images | Yes | Yes | Own recipes only |
| Export JSONL (`GET /recipes/export`) | Yes | Yes | Yes |

---

## 10. Image Upload & JSONL Streaming Export

### Recipe Image Upload
- **Upload / Replace**: `POST /recipes/:id/image` (`multipart/form-data`, field name `image`). Accepts JPEG, PNG, WEBP, GIF up to **5 MB**.
- **Retrieve**: `GET /recipes/:id/image`
- **Delete**: `DELETE /recipes/:id/image`
- Files are stored in `uploads/recipes/` with unique sanitized names and removed asynchronously via `fs/promises.unlink()` when replaced or deleted.

### JSONL Streaming Export
- **Endpoint**: `GET /recipes/export`
- **Content-Type**: `application/x-ndjson; charset=utf-8`
- **Pipeline**:
  - Phase 1: `Readable` (wrapping `better-sqlite3` `.iterate()` cursor) → `Transform` (hydrates ingredients/steps & converts units) → `res` (`Writable`).
  - Phase 2: Mongoose `.cursor()` (`Readable`) → `Transform` → `res` (`Writable`).
- **Unit Conversion Rules** (`src/shared/utils/unitConverter.js`):
  - Mass units converted directly: `kg`, `g`, `mg`, `lb`/`lbs`, `oz` → grams.
  - Volume units (`ml`, `l`/`litre`/`liter`): converted **only** when a valid positive `density` (g/ml) is defined on the ingredient.
  - Non-convertible units (e.g., `piece`) preserve original values and set `conversionSkipped: true` with an explanatory `conversionNote`.

---

## 11. Postman Testing

Import both files from `postman/`:
1. `postman/LG6_Recipe_Sharing_Community.postman_collection.json`
2. `postman/LG6_Local.postman_environment.json`

Run folders **1 → 15** in order. Automated test assertions validate HTTP status codes, JSON response envelopes, and populate environment variables (`adminToken`, `cookToken`, `recipeId`, `ingredientId`, `collectionId`, etc.).

---

## 12. Git Tags & Version History

| Tag | Phase | Modules |
|---|---|---|
| `v1-sqlite` | Phase 1: SQLite REST API | Modules 1–7 |
| `v2-mongodb` | Phase 2: MongoDB & Mongoose REST API | Modules 8–10 |

Commands to inspect or create tags:
```bash
git tag -l
git show v1-sqlite --stat
git show v2-mongodb --stat
```

---

## 13. Additional Documentation

- [API Endpoints Reference](docs/API_ENDPOINTS.md)
- [Database Design & Relationships](docs/DATABASE_DESIGN.md)
- [Module 1–10 File Mapping](docs/MODULE_MAPPING.md)
- [Evaluation Checklist](docs/EVALUATION_CHECKLIST.md)
- [Team Contributions & Ownership](docs/TEAM_CONTRIBUTIONS.md)
