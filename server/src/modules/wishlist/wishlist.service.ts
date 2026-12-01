import prisma from '../../utils/prisma';

export const wishlistService = {
    // Get user's wishlist with full product details
    async getUserWishlist(userId: string) {
        const wishlistItems = await prisma.wishlistItem.findMany({
            where: { userId },
            include: {
                product: {
                    include: {
                        images: true,
                        category: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        // Transform products to match frontend interface
        return wishlistItems.map(item => ({
            ...item.product,
            category: item.product.category.name, // Convert category object to string
            categoryId: item.product.categoryId,
            image: item.product.images[0]?.url || '', // Use first image URL as main image
            images: item.product.images.map(img => img.url), // Convert ProductImage[] to string[]
        }));
    },

    // Add product to wishlist
    async addToWishlist(userId: string, productId: string) {
        // Check if product exists
        const product = await prisma.product.findUnique({
            where: { id: productId },
            include: {
                images: true,
                category: true,
            },
        });

        if (!product) {
            throw new Error('Product not found');
        }

        // Create wishlist item (will fail if duplicate due to unique constraint)
        try {
            await prisma.wishlistItem.create({
                data: {
                    userId,
                    productId,
                },
            });

            // Transform product to match frontend interface
            return {
                ...product,
                category: product.category.name,
                image: product.images[0]?.url || '',
                images: product.images.map(img => img.url),
            };
        } catch (error: any) {
            if (error.code === 'P2002') {
                // Already in wishlist, return product anyway
                return {
                    ...product,
                    category: product.category.name,
                    image: product.images[0]?.url || '',
                    images: product.images.map(img => img.url),
                };
            }
            throw error;
        }
    },

    // Remove product from wishlist
    async removeFromWishlist(userId: string, productId: string) {
        await prisma.wishlistItem.deleteMany({
            where: {
                userId,
                productId,
            },
        });

        return { success: true };
    },

    // Check if product is in wishlist
    async isInWishlist(userId: string, productId: string) {
        const item = await prisma.wishlistItem.findFirst({
            where: {
                userId,
                productId,
            },
        });

        return !!item;
    },

    // Clear entire wishlist
    async clearWishlist(userId: string) {
        await prisma.wishlistItem.deleteMany({
            where: { userId },
        });

        return { success: true };
    },
};
