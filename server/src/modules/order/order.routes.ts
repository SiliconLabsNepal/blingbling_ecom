

import { Router } from 'express';
import * as orderController from './order.controller';
import { authenticate, authenticateOptional } from '../../middleware/auth.middleware';
import { requireAdmin } from '../../middleware/requireAdmin';
import { userLimiter, writeLimiter, adminLimiter } from '../../middleware/rateLimiter.middleware';

const router = Router();



// Customer Routes with appropriate rate limiting
// Customer Routes with appropriate rate limiting
router.post('/', authenticateOptional, writeLimiter, orderController.placeOrder);
router.get('/my-orders', authenticate, userLimiter, orderController.getMyOrders);
router.get('/:id', authenticate, userLimiter, orderController.getOrderDetails);
router.post('/:id/cancel', authenticate, writeLimiter, orderController.cancelOrder);
router.post('/:id/return', authenticate, writeLimiter, orderController.requestReturn);

// Admin Routes with admin rate limiting
router.get('/admin/all', authenticate, requireAdmin, adminLimiter, orderController.getAllOrders);
router.patch('/admin/:id/status', authenticate, requireAdmin, writeLimiter, orderController.updateStatus);
router.post('/admin/returns/:returnId/process', authenticate, requireAdmin, writeLimiter, orderController.processReturn);

export default router;
