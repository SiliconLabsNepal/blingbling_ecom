import apiClient from './apiClient';
import { Product } from '../../context/CartContext';

export const wishlistService = {
    async getWishlist(): Promise<Product[]> {
        const response = await apiClient.get('/wishlist');
        return response.data;
    },

    async addToWishlist(productId: string): Promise<Product> {
        const response = await apiClient.post(`/wishlist/${productId}`);
        return response.data;
    },

    async removeFromWishlist(productId: string): Promise<void> {
        await apiClient.delete(`/wishlist/${productId}`);
    },

    async clearWishlist(): Promise<void> {
        await apiClient.delete('/wishlist');
    },
};
