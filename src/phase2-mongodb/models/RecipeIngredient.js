const mongoose = require('mongoose');

const recipeIngredientSchema = new mongoose.Schema(
  {
    recipe: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recipe',
      required: [true, 'Recipe reference is required']
    },
    ingredient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ingredient',
      required: [true, 'Ingredient reference is required']
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.0001, 'Quantity must be positive']
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      trim: true,
      maxlength: [30, 'Unit cannot exceed 30 characters']
    }
  },
  {
    timestamps: true
  }
);

recipeIngredientSchema.index({ recipe: 1, ingredient: 1 }, { unique: true });

module.exports = mongoose.model('RecipeIngredient', recipeIngredientSchema);
