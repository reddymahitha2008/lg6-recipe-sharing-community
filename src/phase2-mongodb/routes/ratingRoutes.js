const express = require('express');
const ratingController = require('../controllers/ratingController');
const { authenticateToken } = require('../middleware/auth');
const { idParam, updateRatingValidation } = require('../validators/ratingValidator');
const validate = require('../validators/validate');

const router = express.Router();

router.get('/:id', idParam, validate, ratingController.getRatingById);
router.put('/:id', authenticateToken, updateRatingValidation, validate, ratingController.updateRating);
router.delete('/:id', authenticateToken, idParam, validate, ratingController.deleteRating);

module.exports = router;
