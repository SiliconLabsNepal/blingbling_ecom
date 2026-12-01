import { Router } from 'express';
import { wishlistController } from './wishlist.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { userLimiter, writeLimiter } from '../../middleware/rateLimiter.middleware';

const router = Router();

// All wishlist routes require authentication
router.use(authenticate);

router.get('/', userLimiter, wishlistController.getWishlist);
router.post('/:productId', writeLimiter, wishlistController.addToWishlist);
router.delete('/:productId', writeLimiter, wishlistController.removeFromWishlist);
router.delete('/', writeLimiter, wishlistController.clearWishlist);

export default router;
