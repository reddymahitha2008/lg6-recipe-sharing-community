const mongoose = require('mongoose');

const DIET_TYPES = [
  'Vegetarian',
  'Vegan',
  'Non-Vegetarian',
  'Eggetarian',
  'Gluten-Free',
  'Dairy-Free',
  'Keto',
  'Paleo',
  'Other'
];

const recipeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters']
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    cuisine: {
      type: String,
      required: [true, 'Cuisine is required'],
      trim: true,
      minlength: [2, 'Cuisine must be at least 2 characters'],
      maxlength: [80, 'Cuisine cannot exceed 80 characters']
    },
    dietType: {
      type: String,
      required: [true, 'dietType is required'],
      enum: {
        values: DIET_TYPES,
        message: `dietType must be one of: ${DIET_TYPES.join(', ')}`
      }
    },
    cookingTime: {
      type: Number,
      required: [true, 'cookingTime is required'],
      min: [1, 'cookingTime must be at least 1 minute'],
      max: [1440, 'cookingTime cannot exceed 1440 minutes']
    },
    preparationTime: {
      type: Number,
      default: 0,
      min: [0, 'preparationTime cannot be negative'],
      max: [1440, 'preparationTime cannot exceed 1440 minutes']
    },
    servings: {
      type: Number,
      default: 1,
      min: [1, 'servings must be at least 1'],
      max: [100, 'servings cannot exceed 100']
    },
    image: {
      type: String,
      default: null
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author is required']
    },
    ingredients: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RecipeIngredient'
      }
    ],
    steps: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Step'
      }
    ],
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true
  }
);

recipeSchema.index({ title: 1 });
recipeSchema.index({ cuisine: 1 });
recipeSchema.index({ dietType: 1 });
recipeSchema.index({ cookingTime: 1 });
recipeSchema.index({ averageRating: -1, createdAt: -1 });
recipeSchema.index({ author: 1 });

module.exports = {
  Recipe: mongoose.model('Recipe', recipeSchema),
  DIET_TYPES
};
