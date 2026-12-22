# API Endpoints Reference (Phase 1 & Phase 2)

Both phases expose the **exact same REST API contract** with a consistent JSON response envelope.

### Response Envelope

**Success**
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

**Error**
```json
{
  "success": false,
  "message": "Error description",
  "errors": []
}
```

### Health Check
| Method | Endpoint | Auth | Roles | Description | Status |
|---|---|---|---|---|---|
| GET | `/health` | No | Public | API health & active phase (`phase1-sqlite` / `phase2-mongodb`) | 200 |

### 1. Authentication (`/auth`)
| Method | Endpoint | Auth | Body | Status Codes |
|---|---|---|---|---|
| POST | `/auth/register` | No | `{ name, email, password, role?: "cook" }` | 201, 400, 409 |
| POST | `/auth/login` | No | `{ email, password }` | 200, 400, 401 |
| GET | `/auth/me` | JWT | — | 200, 401 |

### 2. Users (`/users`)
| Method | Endpoint | Auth | Roles / Access | Body / Notes | Status Codes |
|---|---|---|---|---|---|
| GET | `/users` | JWT | `admin` | Lists all users (no password hashes) | 200, 401, 403 |
| GET | `/users/:id` | JWT | `admin`, `moderator`, or self | Single user profile | 200, 400, 401, 403, 404 |
| PUT | `/users/:id` | JWT | `admin` or self (`role` change: `admin` only) | `{ name?, email?, role? }` | 200, 400, 401, 403, 404, 409 |
| DELETE | `/users/:id` | JWT | `admin` or self | Deletes user account | 204, 400, 401, 403, 404 |
| GET | `/users/:id/recipes` | No | Public | JOIN / populate user's recipes | 200, 400, 404 |

### 3. Recipes (`/recipes`)
| Method | Endpoint | Auth | Roles / Access | Body / Query | Status Codes |
|---|---|---|---|---|---|
| GET | `/recipes/export` | No | Public | Streams JSONL with gram conversions | 200, 500 |
| POST | `/recipes` | JWT | Any authenticated | `{ title, description, cuisine, dietType, cookingTime, preparationTime?, servings? }` | 201, 400, 401 |
| GET | `/recipes` | No | Public | Query: `title`, `ingredient`, `cuisine`, `dietType`, `maxCookingTime`, `sort` (`rating`/`newest`), `page`, `limit` | 200, 400 |
| GET | `/recipes/:id` | No | Public | Basic recipe record | 200, 400, 404 |
| GET | `/recipes/:id/details` | No | Public | Full recipe with ingredients, steps, ratings & average rating | 200, 400, 404 |
| PUT | `/recipes/:id` | JWT | Owner, `moderator`, `admin` | Partial recipe fields | 200, 400, 401, 403, 404 |
| DELETE | `/recipes/:id` | JWT | Owner, `moderator`, `admin` | Deletes recipe & its image file | 204, 400, 401, 403, 404 |
| POST | `/recipes/:id/image` | JWT | Owner, `moderator`, `admin` | `multipart/form-data`, field `image` (max 5MB, JPEG/PNG/WEBP/GIF) | 200, 400, 401, 403, 404 |
| GET | `/recipes/:id/image` | No | Public | Streams image file from disk | 200, 400, 404 |
| DELETE | `/recipes/:id/image` | JWT | Owner, `moderator`, `admin` | Removes image from disk & DB | 204, 400, 401, 403, 404 |

### 4. Ingredients (`/ingredients`)
| Method | Endpoint | Auth | Roles | Body | Status Codes |
|---|---|---|---|---|---|
| POST | `/ingredients` | JWT | `admin`, `moderator` | `{ name, defaultUnit, density? }` | 201, 400, 401, 403, 409 |
| GET | `/ingredients` | No | Public | List all ingredients | 200 |
| GET | `/ingredients/:id` | No | Public | Get ingredient by ID | 200, 400, 404 |
| PUT | `/ingredients/:id` | JWT | `admin`, `moderator` | `{ name?, defaultUnit?, density? }` | 200, 400, 401, 403, 404, 409 |
| DELETE | `/ingredients/:id` | JWT | `admin` | Rejects if referenced by recipes | 204, 400, 401, 403, 404 |

### 5. Recipe Ingredients
| Method | Endpoint | Auth | Roles / Access | Body | Status Codes |
|---|---|---|---|---|---|
| POST | `/recipes/:id/ingredients` | JWT | Recipe owner, `moderator`, `admin` | `{ ingredientId, quantity, unit }` | 201, 400, 401, 403, 404, 409 |
| GET | `/recipes/:id/ingredients` | No | Public | JOIN / populate recipe ingredients | 200, 400, 404 |
| PUT | `/recipe-ingredients/:id` | JWT | Recipe owner, `moderator`, `admin` | `{ quantity?, unit? }` | 200, 400, 401, 403, 404 |
| DELETE | `/recipe-ingredients/:id` | JWT | Recipe owner, `moderator`, `admin` | Removes ingredient link | 204, 400, 401, 403, 404 |

### 6. Steps
| Method | Endpoint | Auth | Roles / Access | Body | Status Codes |
|---|---|---|---|---|---|
| POST | `/recipes/:id/steps` | JWT | Recipe owner, `moderator`, `admin` | `{ stepNumber, instruction, duration? }` | 201, 400, 401, 403, 404, 409 |
| GET | `/recipes/:id/steps` | No | Public | Ordered by `stepNumber` | 200, 400, 404 |
| GET | `/steps/:id` | No | Public | Single step | 200, 400, 404 |
| PUT | `/steps/:id` | JWT | Recipe owner, `moderator`, `admin` | `{ stepNumber?, instruction?, duration? }` | 200, 400, 401, 403, 404, 409 |
| DELETE | `/steps/:id` | JWT | Recipe owner, `moderator`, `admin` | Removes step | 204, 400, 401, 403, 404 |

### 7. Ratings
| Method | Endpoint | Auth | Roles / Access | Body | Status Codes |
|---|---|---|---|---|---|
| POST | `/recipes/:id/ratings` | JWT | Any authenticated (1 per user/recipe) | `{ rating (1-5), review? }` | 201, 400, 401, 404, 409 |
| GET | `/recipes/:id/ratings` | No | Public | List ratings for recipe | 200, 400, 404 |
| GET | `/ratings/:id` | No | Public | Single rating | 200, 400, 404 |
| PUT | `/ratings/:id` | JWT | Rating owner, `moderator`, `admin` | `{ rating?, review? }` | 200, 400, 401, 403, 404 |
| DELETE | `/ratings/:id` | JWT | Rating owner, `moderator`, `admin` | Removes rating & recalculates average | 204, 400, 401, 403, 404 |

### 8. Collections (`/collections`)
All collection endpoints require JWT authentication.

| Method | Endpoint | Roles / Access | Body | Status Codes |
|---|---|---|---|---|
| POST | `/collections` | Any authenticated | `{ name, description? }` | 201, 400, 401, 409 |
| GET | `/collections` | Own (`cook`); All (`admin`, `moderator`) | Lists collections | 200, 401 |
| GET | `/collections/:id` | Owner, `moderator`, `admin` | Collection with saved recipes | 200, 400, 401, 403, 404 |
| PUT | `/collections/:id` | Owner, `admin` | `{ name?, description? }` | 200, 400, 401, 403, 404, 409 |
| DELETE | `/collections/:id` | Owner, `admin` | Deletes collection | 204, 400, 401, 403, 404 |
| POST | `/collections/:id/recipes` | Owner, `admin` | `{ recipeId }` | 201, 400, 401, 403, 404, 409 |
| GET | `/collections/:id/recipes` | Owner, `moderator`, `admin` | Saved recipes list | 200, 400, 401, 403, 404 |
| DELETE | `/collections/:id/recipes/:recipeId` | Owner, `admin` | Removes recipe from collection | 204, 400, 401, 403, 404 |
