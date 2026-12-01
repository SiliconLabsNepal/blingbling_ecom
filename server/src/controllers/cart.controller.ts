import { Request, Response } from 'express';
import { cartService } from '../services/cart.service';

class CartController {
    /**
     * Get user's cart
     * GET /api/cart
     */
    async getCart(req: Request, res: Response): Promise<void> {
        try {
            const userId = req.user!.id;
            const cart = await cartService.getCart(userId);

            res.json({
                success: true,
                cart
            });
        } catch (error: any) {
            console.error('Get cart error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get cart',
                error: error.message
            });
        }
    }

    /**
     * Add item to cart
     * POST /api/cart/items
     * Body: { productId, variantId?, quantity }
     */
    async addToCart(req: Request, res: Response): Promise<void> {
        try {
            const userId = req.user!.id;
            const { productId, variantId, quantity } = req.body;

            if (!productId || !quantity) {
                res.status(400).json({
                    success: false,
                    message: 'Product ID and quantity are required'
                });
                return;
            }

            if (quantity <= 0) {
                res.status(400).json({
                    success: false,
                    message: 'Quantity must be greater than 0'
                });
                return;
            }

            const cart = await cartService.addToCart(userId, {
                productId,
                variantId,
                quantity
            });

            res.json({
                success: true,
                message: 'Item added to cart',
                cart
            });
        } catch (error: any) {
            console.error('Add to cart error:', error);

            if (error.message.includes('not found')) {
                res.status(404).json({
                    success: false,
                    message: error.message
                });
                return;
            }

            if (error.message.includes('stock')) {
                res.status(400).json({
                    success: false,
                    message: error.message
                });
                return;
            }

            res.status(500).json({
                success: false,
                message: 'Failed to add item to cart',
                error: error.message
            });
        }
    }

    /**
     * Update cart item quantity
     * PUT /api/cart/items/:itemId
     * Body: { quantity }
     */
    async updateCartItem(req: Request, res: Response): Promise<void> {
        try {
            const userId = req.user!.id;
            const { itemId } = req.params;
            const { quantity } = req.body;

            if (!quantity) {
                res.status(400).json({
                    success: false,
                    message: 'Quantity is required'
                });
                return;
            }

            const cart = await cartService.updateCartItem(userId, itemId, quantity);

            res.json({
                success: true,
                message: 'Cart item updated',
                cart
            });
        } catch (error: any) {
            console.error('Update cart item error:', error);

            if (error.message.includes('not found')) {
                res.status(404).json({
                    success: false,
                    message: error.message
                });
                return;
            }

            if (error.message.includes('stock') || error.message.includes('Quantity')) {
                res.status(400).json({
                    success: false,
                    message: error.message
                });
                return;
            }

            res.status(500).json({
                success: false,
                message: 'Failed to update cart item',
                error: error.message
            });
        }
    }

    /**
     * Remove item from cart
     * DELETE /api/cart/items/:itemId
     */
    async removeFromCart(req: Request, res: Response): Promise<void> {
        try {
            const userId = req.user!.id;
            const { itemId } = req.params;

            const cart = await cartService.removeFromCart(userId, itemId);

            res.json({
                success: true,
                message: 'Item removed from cart',
                cart
            });
        } catch (error: any) {
            console.error('Remove from cart error:', error);

            if (error.message.includes('not found')) {
                res.status(404).json({
                    success: false,
                    message: error.message
                });
                return;
            }

            res.status(500).json({
                success: false,
                message: 'Failed to remove item from cart',
                error: error.message
            });
        }
    }

    /**
     * Clear cart
     * DELETE /api/cart
     */
    async clearCart(req: Request, res: Response): Promise<void> {
        try {
            const userId = req.user!.id;
            const cart = await cartService.clearCart(userId);

            res.json({
                success: true,
                message: 'Cart cleared',
                cart
            });
        } catch (error: any) {
            console.error('Clear cart error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to clear cart',
                error: error.message
            });
        }
    }

    /**
     * Merge local cart with database cart (on login)
     * POST /api/cart/merge
     * Body: { items: [{ productId, variantId?, quantity }] }
     */
    async mergeCart(req: Request, res: Response): Promise<void> {
        try {
            const userId = req.user!.id;
            const { items } = req.body;

            if (!items || !Array.isArray(items)) {
                res.status(400).json({
                    success: false,
                    message: 'Items array is required'
                });
                return;
            }

            const cart = await cartService.mergeCart(userId, items);

            res.json({
                success: true,
                message: 'Cart merged successfully',
                cart
            });
        } catch (error: any) {
            console.error('Merge cart error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to merge cart',
                error: error.message
            });
        }
    }
}

export const cartController = new CartController();
