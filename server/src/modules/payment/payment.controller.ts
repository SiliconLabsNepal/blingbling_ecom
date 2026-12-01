
import { Request, Response } from 'express';
import * as paymentService from './payment.service';
import * as orderService from '../order/order.service';

export const initiatePayment = async (req: Request, res: Response) => {
    try {
        const { orderId, paymentMethod } = req.body;

        const order = await orderService.getOrderById(orderId);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Create Payment Record
        await paymentService.createPaymentRecord(orderId, paymentMethod, order.total);

        let result;
        if (paymentMethod === 'ESEWA') {
            result = await paymentService.initiateEsewa(order.total, orderId);
        } else if (paymentMethod === 'KHALTI') {
            const user = (req as any).user || { name: 'Guest', email: 'guest@example.com', phone: '9800000000' };
            result = await paymentService.initiateKhalti(order.total, orderId, user);
        } else if (paymentMethod === 'FONEPAY') {
            result = await paymentService.initiateFonepay(order.total, orderId);
        } else {
            return res.status(400).json({ message: 'Invalid payment method for online payment' });
        }

        res.json(result);
    } catch (error: any) {
        console.error('Initiate Payment Error:', error);
        res.status(500).json({ message: error.message || 'Failed to initiate payment' });
    }
}

export const verifyPayment = async (req: Request, res: Response) => {
    try {
        const { orderId, paymentMethod, gatewayResponse } = req.body;

        let verificationResult;
        if (paymentMethod === 'ESEWA') {
            // Check if it's V2 (has data param) or Legacy
            const esewaData = gatewayResponse.data || gatewayResponse;
            verificationResult = await paymentService.verifyEsewa(esewaData);
        } else if (paymentMethod === 'KHALTI') {
            verificationResult = await paymentService.verifyKhalti(gatewayResponse.pidx);
        } else if (paymentMethod === 'FONEPAY') {
            verificationResult = await paymentService.verifyFonepay(gatewayResponse);
        }

        if (verificationResult?.status === 'COMPLETED') {
            // Update Payment Record
            await paymentService.updatePaymentRecord(orderId, {
                status: 'COMPLETED',
                transactionId: verificationResult.transactionId,
                gatewayResponse: verificationResult.raw
            });

            // Update Order Status
            await orderService.updateOrderStatus(orderId, 'PROCESSING', `Payment verified via ${paymentMethod}`);
            // Also mark generic paymentStatus as PAID on Order model (for backward compatibility if needed) 
            // Although our order.service updateOrderStatus might handle that logic or we update explicitly.
            // Let's assume we need to explicitly set paymentStatus to 'PAID' on the Order if not handled.
        } else {
            await paymentService.updatePaymentRecord(orderId, {
                status: 'FAILED',
                gatewayResponse: verificationResult?.raw
            });
            res.status(400).json({ message: 'Payment verification failed' });
            return;
        }

        res.json({ message: 'Payment verified successfully' });
    } catch (error: any) {
        console.error('Verify Payment Error:', error);
        res.status(500).json({ message: error.message });
    }
}
