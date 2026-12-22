const express = require('express');
const cors = require('cors');
const preventNoSqlInjection = require('./middleware/sanitize');
const requestLogger = require('./middleware/requestLogger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { sendSuccess } = require('../shared/utils/response');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const ingredientRoutes = require('./routes/ingredientRoutes');
const recipeIngredientRoutes = require('./routes/recipeIngredientRoutes');
const stepRoutes = require('./routes/stepRoutes');
const ratingRoutes = require('./routes/ratingRoutes');
const collectionRoutes = require('./routes/collectionRoutes');

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(preventNoSqlInjection);
app.use(requestLogger);

app.get('/health', (req, res) => {
  return sendSuccess(res, 200, 'LG-6 Recipe Sharing Community API (Phase 2 - MongoDB) is running', {
    phase: 'phase2-mongodb',
    status: 'ok'
  });
});

app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/recipes', recipeRoutes);
app.use('/ingredients', ingredientRoutes);
app.use('/recipe-ingredients', recipeIngredientRoutes);
app.use('/steps', stepRoutes);
app.use('/ratings', ratingRoutes);
app.use('/collections', collectionRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
