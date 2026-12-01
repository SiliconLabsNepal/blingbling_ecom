
import { Router } from 'express';
import * as paymentController from './payment.controller';
import { authenticate as protect } from '../../middleware/auth.middleware';

const router = Router();

// /api/payment/initiate
router.post('/initiate', protect, paymentController.initiatePayment);

// /api/payment/verify
router.post('/verify', protect, paymentController.verifyPayment);

export default router;
