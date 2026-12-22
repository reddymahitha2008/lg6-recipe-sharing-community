const mongoose = require('mongoose');

const ingredientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Ingredient name is required'],
      trim: true,
      minlength: [1, 'Ingredient name is required'],
      maxlength: [100, 'Ingredient name cannot exceed 100 characters']
    },
    nameLower: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true
    },
    defaultUnit: {
      type: String,
      required: [true, 'defaultUnit is required'],
      trim: true,
      maxlength: [30, 'defaultUnit cannot exceed 30 characters']
    },
    density: {
      type: Number,
      default: null,
      validate: {
        validator: (v) => v === null || v === undefined || v > 0,
        message: 'density must be a positive number (g/ml)'
      }
    }
  },
  {
    timestamps: true
  }
);

ingredientSchema.pre('save', function syncLower(next) {
  if (this.name) {
    this.nameLower = this.name.trim().toLowerCase();
  }
  next();
});

module.exports = mongoose.model('Ingredient', ingredientSchema);
