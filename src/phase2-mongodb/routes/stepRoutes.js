const express = require('express');
const stepController = require('../controllers/stepController');
const { authenticateToken } = require('../middleware/auth');
const { idParam, updateStepValidation } = require('../validators/stepValidator');
const validate = require('../validators/validate');

const router = express.Router();

router.get('/:id', idParam, validate, stepController.getStepById);
router.put('/:id', authenticateToken, updateStepValidation, validate, stepController.updateStep);
router.delete('/:id', authenticateToken, idParam, validate, stepController.deleteStep);

module.exports = router;
