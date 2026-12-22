const mongoose = require('mongoose');

const stepSchema = new mongoose.Schema(
  {
    recipe: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recipe',
      required: [true, 'Recipe reference is required']
    },
    stepNumber: {
      type: Number,
      required: [true, 'stepNumber is required'],
      min: [1, 'stepNumber must be at least 1']
    },
    instruction: {
      type: String,
      required: [true, 'Instruction is required'],
      trim: true,
      minlength: [3, 'Instruction must be at least 3 characters'],
      maxlength: [2000, 'Instruction cannot exceed 2000 characters']
    },
    duration: {
      type: Number,
      default: 0,
      min: [0, 'Duration cannot be negative'],
      max: [1440, 'Duration cannot exceed 1440 minutes']
    }
  },
  {
    timestamps: true
  }
);

stepSchema.index({ recipe: 1, stepNumber: 1 }, { unique: true });

module.exports = mongoose.model('Step', stepSchema);
