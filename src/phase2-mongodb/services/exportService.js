const { Transform } = require('stream');
const { pipeline } = require('stream/promises');
const { Recipe } = require('../models/Recipe');
const { convertToGrams } = require('../../shared/utils/unitConverter');
const { logError } = require('../../shared/utils/logger');

function createRecipeJsonlTransformStream() {
  return new Transform({
    writableObjectMode: true,
    readableObjectMode: false,
    transform(doc, encoding, callback) {
      try {
        if (!doc || !doc._id || !doc.title) {
          logError('Malformed recipe document encountered during export', { doc });
          return callback();
        }

        const ingredients = (doc.ingredients || []).map((ri) => {
          const ing = ri.ingredient || {};
          const converted = convertToGrams(ri.quantity, ri.unit, ing.density);
          const item = {
            name: ing.name || 'Unknown',
            originalQuantity: converted.originalQuantity,
            originalUnit: converted.originalUnit,
            quantityInGrams: converted.quantityInGrams
          };
          if (converted.conversionSkipped) {
            item.conversionSkipped = true;
            item.conversionNote = converted.conversionNote;
          }
          return item;
        });

        const steps = (doc.steps || [])
          .slice()
          .sort((a, b) => a.stepNumber - b.stepNumber)
          .map((s) => ({
            stepNumber: s.stepNumber,
            instruction: s.instruction,
            duration: s.duration
          }));

        const jsonLine = {
          recipeId: String(doc._id),
          title: doc.title,
          cuisine: doc.cuisine,
          dietType: doc.dietType,
          cookingTime: doc.cookingTime,
          preparationTime: doc.preparationTime,
          servings: doc.servings,
          author: doc.author ? doc.author.name : null,
          ingredients,
          steps,
          rating: doc.averageRating
        };

        this.push(`${JSON.stringify(jsonLine)}\n`);
        return callback();
      } catch (err) {
        logError('MongoDB stream transform error during export', { error: err.message });
        return callback(err);
      }
    }
  });
}

async function streamRecipesAsJsonl(writableStream) {
  const cursor = Recipe.find()
    .populate('author', 'name')
    .populate({
      path: 'ingredients',
      populate: { path: 'ingredient', select: 'name defaultUnit density' }
    })
    .populate('steps')
    .sort({ _id: 1 })
    .cursor();

  const transform = createRecipeJsonlTransformStream();
  await pipeline(cursor, transform, writableStream);
}

module.exports = {
  streamRecipesAsJsonl
};
