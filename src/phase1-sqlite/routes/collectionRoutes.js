const express = require('express');
const collectionController = require('../controllers/collectionController');
const { authenticateToken } = require('../middleware/auth');
const {
  idParam,
  collectionRecipeParams,
  createCollectionValidation,
  updateCollectionValidation,
  addCollectionRecipeValidation
} = require('../validators/collectionValidator');
const validate = require('../validators/validate');

const router = express.Router();

router.use(authenticateToken);

router.post('/', createCollectionValidation, validate, collectionController.createCollection);
router.get('/', collectionController.getCollections);
router.get('/:id', idParam, validate, collectionController.getCollectionById);
router.put('/:id', updateCollectionValidation, validate, collectionController.updateCollection);
router.delete('/:id', idParam, validate, collectionController.deleteCollection);

router.post('/:id/recipes', addCollectionRecipeValidation, validate, collectionController.addRecipeToCollection);
router.get('/:id/recipes', idParam, validate, collectionController.getCollectionRecipes);
router.delete(
  '/:id/recipes/:recipeId',
  collectionRecipeParams,
  validate,
  collectionController.removeRecipeFromCollection
);

module.exports = router;
