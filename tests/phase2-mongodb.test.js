const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/phase2-mongodb/app');
const { connectMongo, disconnectMongo } = require('../src/phase2-mongodb/database/connection');
const User = require('../src/phase2-mongodb/models/User');

describe('Phase 2 (MongoDB) - Complete API & Advanced Search Tests', () => {
  let mongoServer;
  let adminToken;
  let modToken;
  let cook1Token;
  let cook2Token;
  let cook1Id;
  let modId;
  let riceIngId;
  let paneerIngId;
  let biryaniId;
  let paneerCurryId;
  let ratingId;
  let collectionId;

  before(async () => {
    const uri = process.env.MONGO_TEST_URI;
    if (uri) {
      await connectMongo(uri);
    } else {
      mongoServer = await MongoMemoryServer.create();
      await connectMongo(mongoServer.getUri());
    }

    const adminHash = await bcrypt.hash('Admin@123456', 10);
    await User.create({
      name: 'Mongo Admin',
      email: 'admin@mongo.local',
      password: adminHash,
      role: 'admin'
    });
  });

  after(async () => {
    await disconnectMongo();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('GET /health returns 200 for Phase 2', async () => {
    const res = await request(app).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.phase, 'phase2-mongodb');
  });

  it('Auth, RBAC, NoSQL injection & ObjectId validation work', async () => {
    // Reject admin self-registration
    const badReg = await request(app)
      .post('/auth/register')
      .send({ name: 'Bad', email: 'bad@mongo.local', password: 'Password123', role: 'admin' });
    assert.equal(badReg.status, 400);

    // Register cook1, cook2, mod
    const r1 = await request(app)
      .post('/auth/register')
      .send({ name: 'Cook One', email: 'cook1@mongo.local', password: 'Password123' });
    assert.equal(r1.status, 201);
    assert.equal(r1.body.data.user.password, undefined);
    cook1Token = r1.body.data.token;
    cook1Id = r1.body.data.user._id;

    const r2 = await request(app)
      .post('/auth/register')
      .send({ name: 'Cook Two', email: 'cook2@mongo.local', password: 'Password123' });
    assert.equal(r2.status, 201);
    cook2Token = r2.body.data.token;

    const rMod = await request(app)
      .post('/auth/register')
      .send({ name: 'Mod User', email: 'mod@mongo.local', password: 'Password123' });
    assert.equal(rMod.status, 201);
    modId = rMod.body.data.user._id;

    // NoSQL injection attempt in login body
    const nosqlLogin = await request(app)
      .post('/auth/login')
      .send({ email: { $ne: '' }, password: { $ne: '' } });
    assert.equal(nosqlLogin.status, 400);

    // Admin login
    const adminLogin = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@mongo.local', password: 'Admin@123456' });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.data.token;

    // Invalid MongoDB ObjectId -> 400
    const badId = await request(app)
      .get('/recipes/not-an-object-id')
      .set('Authorization', `Bearer ${cook1Token}`);
    assert.equal(badId.status, 400);

    // Prevent self-role modification
    const selfPromote = await request(app)
      .put(`/users/${cook1Id}`)
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ role: 'admin' });
    assert.equal(selfPromote.status, 403);

    // Admin promotes mod
    const promote = await request(app)
      .put(`/users/${modId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'moderator' });
    assert.equal(promote.status, 200);
    assert.equal(promote.body.data.user.role, 'moderator');

    const modLogin = await request(app)
      .post('/auth/login')
      .send({ email: 'mod@mongo.local', password: 'Password123' });
    modToken = modLogin.body.data.token;
  });

  it('CRUD + populate() + Rating aggregation work in MongoDB', async () => {
    const ing1 = await request(app)
      .post('/ingredients')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Basmati Rice', defaultUnit: 'g' });
    assert.equal(ing1.status, 201);
    riceIngId = ing1.body.data.ingredient._id;

    const ing2 = await request(app)
      .post('/ingredients')
      .set('Authorization', `Bearer ${modToken}`)
      .send({ name: 'Paneer', defaultUnit: 'g' });
    assert.equal(ing2.status, 201);
    paneerIngId = ing2.body.data.ingredient._id;

    const rec1 = await request(app)
      .post('/recipes')
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({
        title: 'Vegetable Biryani',
        description: 'Aromatic spiced rice with fresh vegetables.',
        cuisine: 'Indian',
        dietType: 'Vegetarian',
        cookingTime: 45,
        preparationTime: 20,
        servings: 4
      });
    assert.equal(rec1.status, 201);
    biryaniId = rec1.body.data.recipe._id;

    const rec2 = await request(app)
      .post('/recipes')
      .set('Authorization', `Bearer ${cook2Token}`)
      .send({
        title: 'Palak Paneer',
        description: 'Creamy spinach curry with cottage cheese cubes.',
        cuisine: 'Indian',
        dietType: 'Vegetarian',
        cookingTime: 30,
        preparationTime: 15,
        servings: 3
      });
    assert.equal(rec2.status, 201);
    paneerCurryId = rec2.body.data.recipe._id;

    // Link ingredients
    const link1 = await request(app)
      .post(`/recipes/${biryaniId}/ingredients`)
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ ingredientId: riceIngId, quantity: 0.5, unit: 'kg' });
    assert.equal(link1.status, 201);

    const link2 = await request(app)
      .post(`/recipes/${paneerCurryId}/ingredients`)
      .set('Authorization', `Bearer ${cook2Token}`)
      .send({ ingredientId: paneerIngId, quantity: 250, unit: 'g' });
    assert.equal(link2.status, 201);

    // Add step
    const stepRes = await request(app)
      .post(`/recipes/${biryaniId}/steps`)
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ stepNumber: 1, instruction: 'Wash and soak rice for 20 minutes.', duration: 20 });
    assert.equal(stepRes.status, 201);

    // Rate recipes
    const rate1 = await request(app)
      .post(`/recipes/${biryaniId}/ratings`)
      .set('Authorization', `Bearer ${cook2Token}`)
      .send({ rating: 5, review: 'Amazing!' });
    assert.equal(rate1.status, 201);
    ratingId = rate1.body.data.rating._id;

    const rate2 = await request(app)
      .post(`/recipes/${paneerCurryId}/ratings`)
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ rating: 3, review: 'Good' });
    assert.equal(rate2.status, 201);

    // Verify populate() in GET /recipes/:id/details
    const details = await request(app).get(`/recipes/${biryaniId}/details`);
    assert.equal(details.status, 200);
    assert.equal(details.body.data.recipe.averageRating, 5);
    assert.equal(details.body.data.recipe.ingredients.length, 1);
    assert.equal(details.body.data.recipe.ingredients[0].ingredient.name, 'Basmati Rice');
    assert.equal(details.body.data.recipe.steps.length, 1);

    // Collections
    const col = await request(app)
      .post('/collections')
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ name: 'Indian Classics' });
    assert.equal(col.status, 201);
    collectionId = col.body.data.collection._id;

    const saveCol = await request(app)
      .post(`/collections/${collectionId}/recipes`)
      .set('Authorization', `Bearer ${cook1Token}`)
      .send({ recipeId: paneerCurryId });
    assert.equal(saveCol.status, 201);
  });

  it('Module 9: Advanced Recipe Search, Filtering, Sorting & Pagination work', async () => {
    // Case-insensitive title search
    const byTitle = await request(app).get('/recipes?title=BIRYANI');
    assert.equal(byTitle.status, 200);
    assert.equal(byTitle.body.data.recipes.length, 1);
    assert.equal(byTitle.body.data.recipes[0].title, 'Vegetable Biryani');

    // Case-insensitive ingredient search
    const byIng = await request(app).get('/recipes?ingredient=paneer');
    assert.equal(byIng.status, 200);
    assert.equal(byIng.body.data.recipes.length, 1);
    assert.equal(byIng.body.data.recipes[0].title, 'Palak Paneer');

    // Combined filters: cuisine + dietType + maxCookingTime + sort=rating + pagination
    const combined = await request(app).get(
      '/recipes?cuisine=Indian&dietType=Vegetarian&maxCookingTime=45&sort=rating&page=1&limit=1'
    );
    assert.equal(combined.status, 200);
    assert.equal(combined.body.data.recipes.length, 1);
    assert.equal(combined.body.data.recipes[0].title, 'Vegetable Biryani');
    assert.equal(combined.body.data.pagination.totalRecipes, 2);
    assert.equal(combined.body.data.pagination.totalPages, 2);

    // Invalid sort or negative page -> 400
    const badSort = await request(app).get('/recipes?sort=invalid');
    assert.equal(badSort.status, 400);

    const badPage = await request(app).get('/recipes?page=-1');
    assert.equal(badPage.status, 400);
  });

  it('GET /recipes/export streams JSONL in MongoDB phase', async () => {
    const res = await request(app).get('/recipes/export');
    assert.equal(res.status, 200);
    const lines = res.text.trim().split('\n');
    assert.equal(lines.length, 2);
    const biryani = lines.map((l) => JSON.parse(l)).find((r) => r.title === 'Vegetable Biryani');
    assert.equal(biryani.ingredients[0].quantityInGrams, 500);
  });
});
