const bcrypt = require('bcryptjs');
const config = require('../config/env');
const { getDb, closeDb } = require('./connection');
const UserModel = require('../models/userModel');
const IngredientModel = require('../models/ingredientModel');

async function seed() {
  getDb();

  if (!config.adminPassword) {
    throw new Error('ADMIN_PASSWORD must be set in .env before running the seed script');
  }

  const existingAdmin = UserModel.findByEmailWithPassword(config.adminEmail);
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(config.adminPassword, 10);
    UserModel.create({
      name: config.adminName,
      email: config.adminEmail,
      passwordHash,
      role: 'admin'
    });
    console.log(`Seeded admin account: ${config.adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${config.adminEmail}`);
  }

  const defaultIngredients = [
    { name: 'Basmati Rice', defaultUnit: 'g', density: null },
    { name: 'Water', defaultUnit: 'ml', density: 1.0 },
    { name: 'Olive Oil', defaultUnit: 'ml', density: 0.915 },
    { name: 'Milk', defaultUnit: 'ml', density: 1.03 },
    { name: 'All-Purpose Flour', defaultUnit: 'g', density: 0.593 },
    { name: 'Salt', defaultUnit: 'g', density: null },
    { name: 'Tomato', defaultUnit: 'piece', density: null }
  ];

  const existingIngredients = new Set(
    IngredientModel.findAll().map((i) => i.name.toLowerCase())
  );

  for (const ing of defaultIngredients) {
    if (!existingIngredients.has(ing.name.toLowerCase())) {
      IngredientModel.create(ing);
    }
  }
  console.log('Default ingredients verified.');
}

if (require.main === module) {
  seed()
    .then(() => {
      closeDb();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err.message);
      closeDb();
      process.exit(1);
    });
}

module.exports = seed;
