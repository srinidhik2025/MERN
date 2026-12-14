const express = require('express');
const exchangeController = require('../controllers/exchangeController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { exchangeRequestSchema, respondRequestSchema } = require('../utils/schemas');

const router = express.Router();

router.use(protect);

router.get('/requests', asyncHandler(exchangeController.listRequests));
router.post('/requests', validate(exchangeRequestSchema), asyncHandler(exchangeController.sendRequest));
router.patch(
  '/requests/:id/respond',
  validate(respondRequestSchema),
  asyncHandler(exchangeController.respondToRequest)
);
router.patch('/requests/:id/cancel', asyncHandler(exchangeController.cancelRequest));

router.get('/', asyncHandler(exchangeController.listExchanges));
router.patch('/:id/complete', asyncHandler(exchangeController.completeExchange));

module.exports = router;
