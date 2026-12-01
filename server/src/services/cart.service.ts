import prisma from '../utils/prisma';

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
    product: {
        id: string;
        name: string;
        price: number;
        description: string;
        stock: number;
        images: { url: string }[];
        variants: {
            id: string;
            attributes: any;
            price: number;
            stock: number;
        }[];
    };
}

export interface CartWithItems {
    id: string;
    userId: string;
    items: CartItemWithProduct[];
    createdAt: Date;
    updatedAt: Date;
}

class CartService {
    /**
     * Helper to include cart relations
     */
    private getCartInclude() {
        return {
            items: {
                include: {
                    product: {
                        include: {
                            images: {
                                take: 1,
                                orderBy: { id: 'asc' as const }
                            },
                            variants: true,
                            discount: true
                        }
                    }
                }
            }
        };
    }

    /**
     * Refetch cart with all relations
     */
    private async refetchCart(cartId: string): Promise<CartWithItems> {
        const cart = await prisma.cart.findUnique({
            where: { id: cartId },
            include: this.getCartInclude()
        });
        return cart as CartWithItems;
    }

    /**
     * Get or create cart for a user (lightweight - no items)
     */
    private async getOrCreateCartLite(userId: string) {
        let cart = await prisma.cart.findUnique({
            where: { userId }
        });

        if (!cart) {
            cart = await prisma.cart.create({
                data: { userId }
            });
        }

        return cart;
    }

    /**
     * Get cart for a user with all items and relations
     */
    async getCart(userId: string): Promise<CartWithItems> {
        const cart = await prisma.cart.findUnique({
            where: { userId },
            include: this.getCartInclude()
        });

        if (!cart) {
            // Create new cart with empty items
            return await prisma.cart.create({
                data: { userId },
                include: this.getCartInclude()
            }) as CartWithItems;
        }

        return cart as CartWithItems;
    }

    /**
     * Add item to cart or update quantity if exists
     */
    async addToCart(userId: string, input: AddToCartInput): Promise<CartWithItems> {
        const cart = await this.getOrCreateCartLite(userId);

        // Check if product exists
        const product = await prisma.product.findUnique({
            where: { id: input.productId },
            include: { variants: true }
        });

        if (!product) {
            throw new Error('Product not found');
        }

        // Validate stock
        let availableStock = product.stock;
        if (input.variantId) {
            const variant = product.variants.find((v: any) => v.id === input.variantId);
            if (!variant) {
                throw new Error('Variant not found');
            }
            availableStock = variant.stock;
        }

        // Check if item already exists in cart
        const existingItem = await prisma.cartItem.findFirst({
            where: {
                cartId: cart.id,
                productId: input.productId,
                variantId: input.variantId || null
            }
        });

        if (existingItem) {
            // Update quantity
            const newQuantity = existingItem.quantity + input.quantity;

            if (newQuantity > availableStock) {
                throw new Error(`Only ${availableStock} items available in stock`);
            }

            await prisma.cartItem.update({
                where: { id: existingItem.id },
                data: { quantity: newQuantity }
            });
        } else {
            // Create new cart item
            if (input.quantity > availableStock) {
                throw new Error(`Only ${availableStock} items available in stock`);
            }

            await prisma.cartItem.create({
                data: {
                    cartId: cart.id,
                    productId: input.productId,
                    variantId: input.variantId || null,
                    quantity: input.quantity
                }
            });
        }

        // Refetch cart with all product details
        return this.refetchCart(cart.id);
    }

    /**
     * Update cart item quantity
     */
    async updateCartItem(userId: string, itemId: string, quantity: number): Promise<CartWithItems> {
        const cart = await this.getOrCreateCartLite(userId);

        const item = await prisma.cartItem.findFirst({
            where: {
                id: itemId,
                cartId: cart.id
            },
            include: {
                product: {
                    include: { variants: true }
                }
            }
        });

        if (!item) {
            throw new Error('Cart item not found');
        }

        // Validate stock
        let availableStock = item.product.stock;
        if (item.variantId) {
            const variant = item.product.variants.find((v: any) => v.id === item.variantId);
            if (variant) {
                availableStock = variant.stock;
            }
        }

        if (quantity > availableStock) {
            throw new Error(`Only ${availableStock} items available in stock`);
        }

        if (quantity <= 0) {
            throw new Error('Quantity must be greater than 0');
        }

        await prisma.cartItem.update({
            where: { id: itemId },
            data: { quantity }
        });

        return this.refetchCart(cart.id);
    }

    /**
     * Remove item from cart
     */
    async removeFromCart(userId: string, itemId: string): Promise<CartWithItems> {
        const cart = await this.getOrCreateCartLite(userId);

        const item = await prisma.cartItem.findFirst({
            where: {
                id: itemId,
                cartId: cart.id
            }
        });

        if (!item) {
            throw new Error('Cart item not found');
        }

        await prisma.cartItem.delete({
            where: { id: itemId }
        });

        return this.refetchCart(cart.id);
    }

    /**
     * Clear all items from cart
     */
    async clearCart(userId: string): Promise<CartWithItems> {
        const cart = await this.getOrCreateCartLite(userId);

        await prisma.cartItem.deleteMany({
            where: { cartId: cart.id }
        });

        return this.refetchCart(cart.id);
    }

    /**
     * Merge local cart items with database cart (used on login)
     */
    async mergeCart(userId: string, localItems: AddToCartInput[]): Promise<CartWithItems> {
        const cart = await this.getOrCreateCartLite(userId);

        for (const localItem of localItems) {
            // Check if item already exists
            const existingItem = await prisma.cartItem.findFirst({
                where: {
                    cartId: cart.id,
                    productId: localItem.productId,
                    variantId: localItem.variantId || null
                }
            });

            if (existingItem) {
                // Merge quantities
                await prisma.cartItem.update({
                    where: { id: existingItem.id },
                    data: {
                        quantity: existingItem.quantity + localItem.quantity
                    }
                });
            } else {
                // Add new item
                await prisma.cartItem.create({
                    data: {
                        cartId: cart.id,
                        productId: localItem.productId,
                        variantId: localItem.variantId || null,
                        quantity: localItem.quantity
                    }
                });
            }
        }

        return this.refetchCart(cart.id);
    }
}

export const cartService = new CartService();
