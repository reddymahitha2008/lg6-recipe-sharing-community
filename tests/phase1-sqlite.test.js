const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs/promises');
const path = require('path');
const request = require('supertest');
const bcrypt = require('bcryptjs');

// Use in-memory SQLite for isolated deterministic tests
const { getDb, setDb, closeDb } = require('../src/phase1-sqlite/database/connection');
const app = require('../src/phase1-sqlite/app');
const UserModel = require('../src/phase1-sqlite/models/userModel');

describe('Phase 1 (SQLite) - Complete API Integration Tests', () => {
  let adminToken;
  let modToken;
  let cook1Token;
  let cook2Token;
  let cook1Id;
  let modId;
  let recipeId;
  let riceIngId;
  let oilIngId;
  let tomatoIngId;
  let recipeIngId;
  let stepId;
  let ratingId;
  let collectionId;

  before(async () => {
    const memDb = getDb(':memory:');
    setDb(memDb);

    // Seed admin directly in test DB
    const adminHash = await bcrypt.hash('Admin@123456', 10);
    UserModel.create({
      name: 'Test Admin',
      email: 'admin@test.local',
      passwordHash: adminHash,
      role: 'admin'
    });
  });

  after(() => {
    closeDb();
  });

  it('GET /health returns 200', async () => {
    const res = await request(app).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.phase, 'phase1-sqlite');
  });

  it('POST /auth/register registers cook1 and rejects admin self-registration', async () => {
    const badRes = await request(app)
      .post('/auth/register')
      .send({ name: 'Hacker', email: 'hacker@test.local', password: 'Password123', role: 'admin' });
    assert.equal(badRes.status, 400);
    assert.equal(badRes.body.success, false);

    const res1 = await request(app)
      .post('/auth/register')
      .send({ name: 'Cook One', email: 'cook1@test.local', password: 'Password123' });
    assert.equal(res1.status, 201);
    assert.equal(res1.body.data.user.role, 'cook');
    assert.equal(res1.body.data.user.password_hash, undefined);
    cook1Token = res1.body.data.token;
    cook1Id = res1.body.data.user.id;

    // Duplicate email -> 409
    const dupRes = await request(app)
      .post('/auth/register')
      .send({ name: 'Cook One Dup', email: 'cook1@test.local', password: 'Password123' });
    assert.equal(dupRes.status, 409);

    // Register cook2 & moderator candidate
    const res2 = await request(app)
      .post('/auth/register')
      .send({ name: 'Cook Two', email: 'cook2@test.local', password: 'Password123' });
    assert.equal(res2.status, 201);
    cook2Token = res2.body.data.token;

    const modReg = await request(app)
      .post('/auth/register')
      .send({ name: 'Mod User', email: 'mod@test.local', password: 'Password123' });
    assert.equal(modReg.status, 201);
    modId = modReg.body.data.user.id;
  });

  it('POST /auth/login and GET /auth/me enforce JWT authentication', async () => {
    const badLogin = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@test.local', password: 'WrongPassword' });
    assert.equal(badLogin.status, 401);

    const adminLogin = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@test.local', password: 'Admin@123456' });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.data.token;

    const missingAuth = await request(app).get('/auth/me');
    assert.equal(missingAuth.status, 401);

    const invalidAuth = await request(app)
      .get('/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(invalidAuth.status, 401);

    const meRes = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.role, 'admin');
  });

  it('RBAC: Admin promotes moderator; cook cannot self-promote or list all users', async () => {
    const cookListUsers = await request(app)
      .get('/users')
      .set('Authorization', `Bearer ${cook1Token}`);
    assert.equal(cookListUsers.status, 403);

    const selfPromote = await request(app)
      .put(`/users/${cook1Id}`)
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ role: 'admin' });
    assert.equal(selfPromote.status, 403);

    const promote = await request(app)
      .put(`/users/${modId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'moderator' });
    assert.equal(promote.status, 200);
    assert.equal(promote.body.data.user.role, 'moderator');

    const modLogin = await request(app)
      .post('/auth/login')
      .send({ email: 'mod@test.local', password: 'Password123' });
    modToken = modLogin.body.data.token;
  });

  it('Ingredients CRUD works with role enforcement', async () => {
    const cookCreate = await request(app)
      .post('/ingredients')
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ name: 'Sugar', defaultUnit: 'g' });
    assert.equal(cookCreate.status, 403);

    const r1 = await request(app)
      .post('/ingredients')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Basmati Rice', defaultUnit: 'g' });
    assert.equal(r1.status, 201);
    riceIngId = r1.body.data.ingredient.id;

    const r2 = await request(app)
      .post('/ingredients')
      .set('Authorization', `Bearer ${modToken}`)
      .send({ name: 'Olive Oil', defaultUnit: 'ml', density: 0.915 });
    assert.equal(r2.status, 201);
    oilIngId = r2.body.data.ingredient.id;

    const r3 = await request(app)
      .post('/ingredients')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Tomato', defaultUnit: 'piece' });
    assert.equal(r3.status, 201);
    tomatoIngId = r3.body.data.ingredient.id;

    const list = await request(app).get('/ingredients');
    assert.equal(list.status, 200);
    assert.equal(list.body.data.ingredients.length, 3);
  });

  it('Recipes, Recipe Ingredients, Steps, and JOIN endpoints work end-to-end', async () => {
    const createRes = await request(app)
      .post('/recipes')
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({
        title: 'Vegetable Biryani',
        description: 'Aromatic Indian rice dish with spices and vegetables.',
        cuisine: 'Indian',
        dietType: 'Vegetarian',
        cookingTime: 45,
        preparationTime: 20,
        servings: 4
      });
    assert.equal(createRes.status, 201);
    recipeId = createRes.body.data.recipe.id;

    // Add ingredients (kg, ml with density, piece without density)
    const ri1 = await request(app)
      .post(`/recipes/${recipeId}/ingredients`)
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ ingredientId: riceIngId, quantity: 0.5, unit: 'kg' });
    assert.equal(ri1.status, 201);
    recipeIngId = ri1.body.data.recipeIngredient.id;

    const ri2 = await request(app)
      .post(`/recipes/${recipeId}/ingredients`)
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ ingredientId: oilIngId, quantity: 100, unit: 'ml' });
    assert.equal(ri2.status, 201);

    const ri3 = await request(app)
      .post(`/recipes/${recipeId}/ingredients`)
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ ingredientId: tomatoIngId, quantity: 2, unit: 'piece' });
    assert.equal(ri3.status, 201);

    // Cook2 cannot modify Cook1's recipe ingredients
    const forbiddenRi = await request(app)
      .put(`/recipe-ingredients/${recipeIngId}`)
      .set('Authorization', `Bearer ${cook2Token}`)
      .send({ quantity: 1, unit: 'kg' });
    assert.equal(forbiddenRi.status, 403);

    // Add step
    const s1 = await request(app)
      .post(`/recipes/${recipeId}/steps`)
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ stepNumber: 1, instruction: 'Rinse and soak basmati rice for 20 minutes.', duration: 20 });
    assert.equal(s1.status, 201);
    stepId = s1.body.data.step.id;

    // JOIN endpoint: GET /recipes/:id/details
    const details = await request(app).get(`/recipes/${recipeId}/details`);
    assert.equal(details.status, 200);
    assert.equal(details.body.data.recipe.ingredients.length, 3);
    assert.equal(details.body.data.recipe.steps.length, 1);

    // JOIN endpoint: GET /recipes/:id/ingredients
    const ingRes = await request(app).get(`/recipes/${recipeId}/ingredients`);
    assert.equal(ingRes.status, 200);
    assert.equal(ingRes.body.data.ingredients.length, 3);

    // JOIN endpoint: GET /users/:id/recipes
    const userRecipes = await request(app).get(`/users/${cook1Id}/recipes`);
    assert.equal(userRecipes.status, 200);
    assert.equal(userRecipes.body.data.recipes.length, 1);
  });

  it('Ratings & Collections CRUD work with ownership and duplicate constraints', async () => {
    const rateRes = await request(app)
      .post(`/recipes/${recipeId}/ratings`)
      .set('Authorization', `Bearer ${cook2Token}`)
      .send({ rating: 5, review: 'Delicious and fragrant!' });
    assert.equal(rateRes.status, 201);
    ratingId = rateRes.body.data.rating.id;

    // Duplicate rating by same user -> 409
    const dupRate = await request(app)
      .post(`/recipes/${recipeId}/ratings`)
      .set('Authorization', `Bearer ${cook2Token}`)
      .send({ rating: 4 });
    assert.equal(dupRate.status, 409);

    // Update rating
    const updRate = await request(app)
      .put(`/ratings/${ratingId}`)
      .set('Authorization', `Bearer ${cook2Token}`)
      .send({ rating: 4, review: 'Great!' });
    assert.equal(updRate.status, 200);
    assert.equal(updRate.body.data.rating.rating, 4);

    // Create collection
    const colRes = await request(app)
      .post('/collections')
      .set('Authorization', `Bearer ${cook2Token}`)
      .send({ name: 'Weekend Favorites', description: 'Recipes for Sunday lunch' });
    assert.equal(colRes.status, 201);
    collectionId = colRes.body.data.collection.id;

    // Save recipe to collection
    const addColRes = await request(app)
      .post(`/collections/${collectionId}/recipes`)
      .set('Authorization', `Bearer ${cook2Token}`)
      .send({ recipeId });
    assert.equal(addColRes.status, 201);

    // GET /collections/:id/recipes
    const colRecipes = await request(app)
      .get(`/collections/${collectionId}/recipes`)
      .set('Authorization', `Bearer ${cook2Token}`);
    assert.equal(colRecipes.status, 200);
    assert.equal(colRecipes.body.data.recipes.length, 1);
  });

  it('Recipe image upload, retrieval, invalid type rejection, and deletion work', async () => {
    const tmpImg = path.join(__dirname, 'temp-test-image.png');
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    await fs.writeFile(tmpImg, pngHeader);

    try {
      const uploadRes = await request(app)
        .post(`/recipes/${recipeId}/image`)
        .set('Authorization', `Bearer ${cook1Token}`)
        .attach('image', tmpImg);
      assert.equal(uploadRes.status, 200);
      assert.ok(uploadRes.body.data.imagePath);

      const getImgRes = await request(app).get(`/recipes/${recipeId}/image`);
      assert.equal(getImgRes.status, 200);

      // Invalid file type
      const badImg = path.join(__dirname, 'temp-bad.txt');
      await fs.writeFile(badImg, 'not an image');
      const badUpload = await request(app)
        .post(`/recipes/${recipeId}/image`)
        .set('Authorization', `Bearer ${cook1Token}`)
        .attach('image', badImg);
      assert.equal(badUpload.status, 400);
      await fs.unlink(badImg);

      // Delete image
      const delImg = await request(app)
        .delete(`/recipes/${recipeId}/image`)
        .set('Authorization', `Bearer ${cook1Token}`);
      assert.equal(delImg.status, 204);
    } finally {
      await fs.unlink(tmpImg).catch(() => {});
    }
  });

  it('GET /recipes/export streams valid JSONL with gram conversions', async () => {
    const res = await request(app).get('/recipes/export');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /application\/x-ndjson/);

    const lines = res.text.trim().split('\n');
    assert.equal(lines.length, 1);

    const parsed = JSON.parse(lines[0]);
    assert.equal(parsed.recipeId, recipeId);
    assert.equal(parsed.title, 'Vegetable Biryani');
    assert.equal(parsed.rating, 4);

    const rice = parsed.ingredients.find((i) => i.name === 'Basmati Rice');
    assert.equal(rice.originalQuantity, 0.5);
    assert.equal(rice.originalUnit, 'kg');
    assert.equal(rice.quantityInGrams, 500);

    const oil = parsed.ingredients.find((i) => i.name === 'Olive Oil');
    assert.equal(oil.quantityInGrams, 91.5); // 100ml * 0.915

    const tomato = parsed.ingredients.find((i) => i.name === 'Tomato');
    assert.equal(tomato.quantityInGrams, null);
    assert.equal(tomato.conversionSkipped, true);
  });
});
