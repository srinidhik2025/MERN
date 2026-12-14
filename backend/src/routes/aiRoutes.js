const express = require('express');
const aiController = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimit');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect, aiLimiter);

router.get('/recommend-skills', asyncHandler(aiController.recommendSkills));
router.get('/recommend-partners', asyncHandler(aiController.recommendPartners));
router.post('/learning-path', asyncHandler(aiController.generateLearningPath));
router.post('/learning-objectives', asyncHandler(aiController.generateObjectives));
router.post('/summarize-resource', asyncHandler(aiController.summarizeResource));
router.post('/skill-description', asyncHandler(aiController.generateSkillDescription));
router.post('/ask', asyncHandler(aiController.askAssistant));

module.exports = router;
