const bcrypt = require('bcryptjs');
const config = require('../config/env');
const { connectMongo, disconnectMongo } = require('./connection');
const User = require('../models/User');
const Ingredient = require('../models/Ingredient');

async function seed() {
  await connectMongo();

  if (!config.adminPassword) {
    throw new Error('ADMIN_PASSWORD must be set in .env before running the seed script');
  }

  const existingAdmin = await User.findOne({ email: config.adminEmail.toLowerCase() });
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(config.adminPassword, 10);
    await User.create({
      name: config.adminName,
      email: config.adminEmail,
      password: hashedPassword,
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

  for (const ing of defaultIngredients) {
    const existing = await Ingredient.findOne({ nameLower: ing.name.toLowerCase() });
    if (!existing) {
      await Ingredient.create(ing);
    }
  }
  console.log('Default ingredients verified.');
}

if (require.main === module) {
  seed()
    .then(async () => {
      await disconnectMongo();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('MongoDB seed failed:', err.message);
      await disconnectMongo();
      process.exit(1);
    });
}

module.exports = seed;
