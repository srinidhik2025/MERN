const express = require('express');
const skillController = require('../controllers/skillController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { skillSchema } = require('../utils/schemas');

const router = express.Router();

router.get('/', asyncHandler(skillController.listSkills));
router.get('/categories', asyncHandler(skillController.getCategories));
router.get('/mine', protect, asyncHandler(skillController.getMySkills));
router.get('/:id', asyncHandler(skillController.getSkillById));
router.post('/', protect, validate(skillSchema), asyncHandler(skillController.createSkill));
router.put('/:id', protect, asyncHandler(skillController.updateSkill));
router.delete('/:id', protect, asyncHandler(skillController.deleteSkill));

module.exports = router;
