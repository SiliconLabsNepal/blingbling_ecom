import apiClient from './apiClient';

export interface AddToCartInput {
    productId: string;
    variantId?: string;
    quantity: number;
}

export interface CartItemWithProduct {
    id: string;
    productId: string;
    variantId: string | null;
    quantity: number;
    createdAt: string;
    updatedAt: string;
    product: {
        id: string;
        name: string;
        price: number;
        description: string;
        stock: number;
        categoryId?: string; // Optional to handle legacy data
        images: { url: string }[];
        variants: {
            id: string;
            attributes: any;
            price: number;
            stock: number;
        }[];
        discount?: {
            id: string;
            code: string;
            description?: string;
            type: 'PERCENTAGE' | 'FIXED';
            value: number;
            startDate: string;
            endDate: string;
            isActive: boolean;
        };
    };
}

export interface CartResponse {
    success: boolean;
    cart: {
        id: string;
        userId: string;
        items: CartItemWithProduct[];
        createdAt: string;
        updatedAt: string;
    };
}

class CartAPI {
    /**
     * Get user's cart
     */
    async getCart(): Promise<CartResponse> {
        const response = await apiClient.get('/cart');
        return response.data;
    }

    /**
     * Add item to cart
     */
    async addToCart(input: AddToCartInput): Promise<CartResponse> {
        const response = await apiClient.post('/cart/items', input);
        return response.data;
    }

    /**
     * Update cart item quantity
     */
    async updateCartItem(itemId: string, quantity: number): Promise<CartResponse> {
        const response = await apiClient.put(`/cart/items/${itemId}`, { quantity });
        return response.data;
    }

    /**
     * Remove item from cart
     */
    async removeFromCart(itemId: string): Promise<CartResponse> {
        const response = await apiClient.delete(`/cart/items/${itemId}`);
        return response.data;
    }

    /**
     * Clear cart
     */
    async clearCart(): Promise<CartResponse> {
        const response = await apiClient.delete('/cart');
        return response.data;
    }

    /**
     * Merge local cart with server cart (on login)
     */
    async mergeCart(items: AddToCartInput[]): Promise<CartResponse> {
        const response = await apiClient.post('/cart/merge', { items });
        return response.data;
    }
}

export const cartAPI = new CartAPI();
