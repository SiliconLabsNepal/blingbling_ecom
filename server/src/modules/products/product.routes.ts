import { Router } from 'express';
import * as productController from './product.controller';
import { apiLimiter } from '../../middleware/rateLimiter.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { requireAdmin } from '../../middleware/requireAdmin';
import { validateRequest } from '../../middleware/validateRequest';
import { createProductSchema, updateProductSchema, createCategorySchema } from '../../schemas/product.schemas';

const router = Router();

// Public product endpoints with general rate limiting
router.get('/', apiLimiter, productController.getProducts);
router.get('/featured', apiLimiter, productController.getFeaturedProducts);
router.get('/categories', apiLimiter, productController.getCategories);
router.get('/:id', apiLimiter, productController.getProductById);

// Admin routes
router.post(
    '/',
    authenticate,
    requireAdmin,
    validateRequest(createProductSchema),
    productController.createProduct
);

router.put(
    '/:id',
    authenticate,
    requireAdmin,
    validateRequest(updateProductSchema),
    productController.updateProduct
);

router.delete(
    '/:id',
    authenticate,
    requireAdmin,
    productController.deleteProduct
);

router.post(
    '/categories',
    authenticate,
    requireAdmin,
    validateRequest(createCategorySchema),
    productController.createCategory
);

export default router;
