
import { Router } from 'express';
import * as adminController from './admin.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireAdmin } from '../../middleware/requireAdmin';
import { adminLimiter, writeLimiter } from '../../middleware/rateLimiter.middleware';

const router = Router();

// All admin routes require authentication AND admin role
router.use(authenticate, requireAdmin);

// User management with appropriate rate limiting
router.get('/users', adminLimiter, adminController.getAllUsers);
router.put('/users/:id/role', writeLimiter, adminController.updateUserRole);
router.delete('/users/:id', writeLimiter, adminController.deleteUser);

// Statistics
router.get('/orders/stats', adminLimiter, adminController.getOrderStatistics);

// Product import
router.post('/products/import', writeLimiter, adminController.bulkImportProducts);

export default router;
