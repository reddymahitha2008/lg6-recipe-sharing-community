const express = require('express');
const userController = require('../controllers/userController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { idParam, updateUserValidation } = require('../validators/userValidator');
const validate = require('../validators/validate');

const router = express.Router();

router.get('/', authenticateToken, authorizeRoles('admin'), userController.getAllUsers);
router.get('/:id', authenticateToken, idParam, validate, userController.getUserById);
router.put('/:id', authenticateToken, updateUserValidation, validate, userController.updateUser);
router.delete('/:id', authenticateToken, idParam, validate, userController.deleteUser);
router.get('/:id/recipes', idParam, validate, userController.getUserRecipes);

module.exports = router;
