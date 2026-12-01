import { Router } from 'express';
import * as authController from './auth.controller';
import * as addressController from './address.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validateRequest } from '../../middleware/validateRequest';
import { upload } from '../../middleware/upload.middleware';
import { authLimiter, apiLimiter } from '../../middleware/rateLimiter.middleware';
import {
    registerSchema,
    loginSchema,
    updateProfileSchema,
    changePasswordSchema,
    createAddressSchema,
    updateAddressSchema,
    forgotPasswordSchema,
    resetPasswordSchema
} from '../../schemas/auth.schemas';

const router = Router();

// Public routes
router.post('/register', authLimiter, validateRequest(registerSchema), authController.register);
router.post('/login', authLimiter, validateRequest(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.post('/forgot-password', authLimiter, validateRequest(forgotPasswordSchema), authController.requestPasswordReset);
router.post('/reset-password', authLimiter, validateRequest(resetPasswordSchema), authController.resetPassword);

// Protected routes - User profile
router.get('/me', authenticate, apiLimiter, authController.getMe);
router.post('/request-deletion', authenticate, authLimiter, authController.requestDeletionHandler);
router.delete('/me', authenticate, authLimiter, authController.deleteAccountHandler);
router.put('/profile', authenticate, apiLimiter, validateRequest(updateProfileSchema), authController.updateProfile);
router.put('/password', authenticate, authLimiter, validateRequest(changePasswordSchema), authController.changePassword);

// Protected routes - Profile picture
router.post('/profile/picture', authenticate, upload.single('profilePicture'), authController.uploadProfilePictureHandler);
router.delete('/profile/picture', authenticate, authController.deleteProfilePictureHandler);

// Protected routes - Address management
router.get('/addresses', authenticate, addressController.getAddresses);
router.post('/addresses', authenticate, validateRequest(createAddressSchema), addressController.createAddress);
router.put('/addresses/:id', authenticate, validateRequest(updateAddressSchema), addressController.updateAddress);
router.delete('/addresses/:id', authenticate, addressController.deleteAddress);
router.patch('/addresses/:id/default', authenticate, addressController.setDefaultAddress);

export default router;
