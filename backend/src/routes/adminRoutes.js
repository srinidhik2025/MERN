const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { reportSchema } = require('../utils/schemas');

const router = express.Router();

// Any authenticated member can submit a moderation report
router.post('/reports', protect, validate(reportSchema), asyncHandler(adminController.createReport));

// Strict server-side RBAC for admin-only endpoints
router.use(protect, requireRole('admin'));

router.get('/overview', asyncHandler(adminController.getAdminOverview));
router.get('/users', asyncHandler(adminController.listAllUsers));
router.patch('/users/:id', asyncHandler(adminController.updateUserStatus));
router.get('/skills', asyncHandler(adminController.listAllSkills));
router.patch('/skills/:id', asyncHandler(adminController.moderateSkill));
router.get('/reports', asyncHandler(adminController.listReports));
router.patch('/reports/:id', asyncHandler(adminController.resolveReport));
router.get('/exchanges', asyncHandler(adminController.listExchangesAdmin));
router.get('/logs', asyncHandler(adminController.listActivityLogs));

module.exports = router;
