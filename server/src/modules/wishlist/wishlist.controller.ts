import { Request, Response } from 'express';
import { wishlistService } from './wishlist.service';

export const wishlistController = {
    // GET /wishlist
    async getWishlist(req: Request, res: Response) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                return res.status(401).json({ error: 'Unauthorized' });
            }

            const wishlist = await wishlistService.getUserWishlist(userId);
            res.json(wishlist);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // POST /wishlist/:productId
    async addToWishlist(req: Request, res: Response) {
        try {
            const userId = req.user?.id;
            const { productId } = req.params;

            if (!userId) {
                return res.status(401).json({ error: 'Unauthorized' });
            }

            const product = await wishlistService.addToWishlist(userId, productId);
            res.json(product);
        } catch (error: any) {
            if (error.message === 'Product not found') {
                return res.status(404).json({ error: error.message });
            }
            res.status(500).json({ error: error.message });
        }
    },

    // DELETE /wishlist/:productId
    async removeFromWishlist(req: Request, res: Response) {
        try {
            const userId = req.user?.id;
            const { productId } = req.params;

            if (!userId) {
                return res.status(401).json({ error: 'Unauthorized' });
            }

            const result = await wishlistService.removeFromWishlist(userId, productId);
            res.json(result);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // DELETE /wishlist
    async clearWishlist(req: Request, res: Response) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                return res.status(401).json({ error: 'Unauthorized' });
            }

            const result = await wishlistService.clearWishlist(userId);
            res.json(result);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },
};
