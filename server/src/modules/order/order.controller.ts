
import { Request, Response } from 'express';
import * as orderService from './order.service';
import * as notificationService from '../../services/notification.service';

// Place Order
export const placeOrder = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user?.id || null;
        const { items, shippingAddress, paymentMethod } = req.body;
        console.log('Place Order Request Body:', JSON.stringify(req.body, null, 2));

        if (!items || items.length === 0) {
            return res.status(400).json({ message: 'Order items are required' });
        }

        if (!shippingAddress) {
            return res.status(400).json({ message: 'Shipping address is required' });
        }

        const order = await orderService.createOrder(userId, items, shippingAddress, paymentMethod);

        // Notification Triggers
        // 1. Send confirmation to user
        const userEmail = (req as any).user?.email || order.user?.email || (order.shippingAddress as any)?.email; // Fallback attempts
        if (userEmail) {
            // Ensure order object works with template expectations
            const notificationOrder = { ...order, user: (req as any).user };
            await notificationService.sendOrderConfirmation(userEmail, notificationOrder).catch(err => console.error("Failed to send confirmation email", err));
        }

        // 2. Alert Admin
        await notificationService.sendAdminNewOrderAlert(order).catch(err => console.error("Failed to send admin alert", err));

        res.status(201).json(order);
    } catch (error: any) {
        console.error('Place Order Error:', error);
        res.status(400).json({ message: error.message || 'Failed to place order' });
    }
};

// Get My Orders
export const getMyOrders = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const orders = await orderService.getUserOrders(userId);
        res.json(orders);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

// Get Order Details
export const getOrderDetails = async (req: Request, res: Response) => {
    try {
        const orderId = req.params.id;
        const order = await orderService.getOrderById(orderId);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Authorization check: User can only see their own orders (unless admin - to be refined)
        const userId = (req as any).user.id;
        // Ideally we check role here too, but for Customer flow:
        if (order.userId !== userId && (req as any).user.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        res.json(order);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

// Cancel Order
export const cancelOrder = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const orderId = req.params.id;
        const result = await orderService.cancelOrder(orderId, userId);

        // Notify User
        const userEmail = (req as any).user.email;
        if (userEmail) {
            const orderForEmail = { ...result, user: (req as any).user };
            await notificationService.sendOrderCancellation(userEmail, orderForEmail)
                .catch(err => console.error("Failed to send cancellation email", err));
            // Alert Admin
            await notificationService.sendAdminOrderCancellationAlert(orderForEmail)
                .catch(err => console.error("Failed to send admin cancellation alert", err));
        }

        res.json(result);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

// Admin: Get All Orders
export const getAllOrders = async (req: Request, res: Response) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const status = req.query.status as string;

        const result = await orderService.getAllOrders(page, limit, status);
        res.json(result);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
}

// Admin: Update Status
export const updateStatus = async (req: Request, res: Response) => {
    try {
        const { status, note } = req.body;
        const orderId = req.params.id;

        const result = await orderService.updateOrderStatus(orderId, status, note);

        // Notify User of Status Update
        // We need to fetch the order with user details to get the email
        const orderWithUser = await orderService.getOrderById(orderId);
        const userEmail = orderWithUser?.user?.email;

        if (userEmail && orderWithUser) {
            await notificationService.sendStatusUpdate(userEmail, orderWithUser, status).catch(err => console.error("Failed to send status update email", err));
        }

        res.json(result);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
}

export const requestReturn = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const orderId = req.params.id;
        const { reason } = req.body;
        const result = await orderService.requestReturn(orderId, userId, reason);

        // Notify User
        const userEmail = (req as any).user.email;
        if (userEmail) {
            // We need basic order info for the template. Result is returnReq, not order.
            // But we can re-fetch or construct basic info.
            // Ideally fetching order is safer.
            const order = await orderService.getOrderById(orderId);
            if (order) {
                await notificationService.sendReturnRequest(userEmail, order, reason)
                    .catch(err => console.error("Failed to send return request email", err));

                // Alert Admin
                await notificationService.sendAdminReturnRequestAlert(order, reason)
                    .catch(err => console.error("Failed to send admin return request alert", err));
            }
        }

        res.json(result);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
}

export const processReturn = async (req: Request, res: Response) => {
    try {
        const returnId = req.params.returnId;
        const { status, restock } = req.body;
        const result = await orderService.processReturn(returnId, status, restock);

        // Notify User of Decision
        // result is the updated return request (which includes orderId)
        // Let's rely on fetching FRESH order data to be safe and simple.

        if (result && result.orderId) {
            const order = await orderService.getOrderById(result.orderId);
            const userEmail = order?.user?.email;

            if (userEmail && order) {
                if (status === 'APPROVED') {
                    await notificationService.sendReturnApproved(userEmail, order)
                        .catch(err => console.error("Failed to send return approved email", err));
                } else {
                    await notificationService.sendReturnRejected(userEmail, order)
                        .catch(err => console.error("Failed to send return rejected email", err));
                }
            }
        }

        res.json(result);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
}
