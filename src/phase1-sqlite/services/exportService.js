const { Readable, Transform } = require('stream');
const { pipeline } = require('stream/promises');
const fs = require('fs');
const fsPromises = require('fs/promises');
const path = require('path');
const RecipeModel = require('../models/recipeModel');
const RecipeIngredientModel = require('../models/recipeIngredientModel');
const StepModel = require('../models/stepModel');
const { convertToGrams } = require('../../shared/utils/unitConverter');
const { logError } = require('../../shared/utils/logger');

/**
 * Create a Readable stream that pulls recipe rows lazily from SQLite
 * using better-sqlite3's statement.iterate() cursor.
 */
function createRecipeReadableStream() {
  const iterator = RecipeModel.iterateAllForExport();
  return new Readable({
    objectMode: true,
    read() {
      try {
        const next = iterator.next();
        if (next.done) {
          this.push(null);
        } else {
          this.push(next.value);
        }
      } catch (err) {
        this.destroy(err);
      }
    }
  });
}

/**
 * Create a Transform stream that enriches each recipe with ingredients & steps,
 * converts ingredient quantities to grams, validates rows, and outputs JSONL strings.
 */
function createRecipeJsonlTransformStream() {
  return new Transform({
    writableObjectMode: true,
    readableObjectMode: false,
    transform(row, encoding, callback) {
      try {
        if (!row || !row.recipeId || !row.title) {
          const malformedErr = new Error('Malformed recipe row encountered during export');
          logError(malformedErr.message, { row });
          return callback();
        }

        const rawIngredients = RecipeIngredientModel.findByRecipeId(row.recipeId);
        const rawSteps = StepModel.findByRecipeId(row.recipeId);

        const ingredients = rawIngredients.map((ing) => {
          const converted = convertToGrams(ing.quantity, ing.unit, ing.density);
          const item = {
            name: ing.name,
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

        const steps = rawSteps.map((s) => ({
          stepNumber: s.step_number,
          instruction: s.instruction,
          duration: s.duration
        }));

        const jsonLine = {
          recipeId: row.recipeId,
          title: row.title,
          cuisine: row.cuisine,
          dietType: row.dietType,
          cookingTime: row.cookingTime,
          preparationTime: row.preparationTime,
          servings: row.servings,
          author: row.authorName,
          ingredients,
          steps,
          rating: row.rating
        };

        this.push(`${JSON.stringify(jsonLine)}\n`);
        return callback();
      } catch (err) {
        logError('Stream transform error during recipe export', { error: err.message });
        return callback(err);
      }
    }
  });
}

/**
 * Stream recipes as JSONL directly to a Writable stream (such as Express res or file stream).
 * @param {import('stream').Writable} writableStream
 */
async function streamRecipesAsJsonl(writableStream) {
  const readable = createRecipeReadableStream();
  const transform = createRecipeJsonlTransformStream();
  await pipeline(readable, transform, writableStream);
}

/**
 * Stream recipes as JSONL to a file on disk inside exports/.
 * @param {string} [filename]
 */
async function exportRecipesToFile(filename = `recipes-export-${Date.now()}.jsonl`) {
  const exportDir = path.resolve(process.cwd(), 'exports');
  await fsPromises.mkdir(exportDir, { recursive: true });
  const filePath = path.join(exportDir, filename);
  const fileStream = fs.createWriteStream(filePath, { encoding: 'utf8' });
  await streamRecipesAsJsonl(fileStream);
  return filePath;
}

module.exports = {
  createRecipeReadableStream,
  createRecipeJsonlTransformStream,
  streamRecipesAsJsonl,
  exportRecipesToFile
};
