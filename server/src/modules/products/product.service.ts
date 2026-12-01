import prisma from '../../utils/prisma';

// Get all products with optional filtering and pagination
export const getAllProducts = async (params?: {
    category?: string;
    search?: string;
    sort?: string;
    page?: number;
    limit?: number;
}) => {
    const { category, search, sort, page = 1, limit = 20 } = params || {};

    // Build where clause
    const where: any = {};

    if (category) {
        where.category = {
            name: {
                equals: category,
                mode: 'insensitive'
            }
        };
    }

    if (search) {
        where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } }
        ];
    }

    // Build orderBy clause
    let orderBy: any = { createdAt: 'desc' }; // Default sort

    if (sort === 'price_asc') {
        orderBy = { price: 'asc' };
    } else if (sort === 'price_desc') {
        orderBy = { price: 'desc' };
    } else if (sort === 'name_asc') {
        orderBy = { name: 'asc' };
    } else if (sort === 'name_desc') {
        orderBy = { name: 'desc' };
    } else if (sort === 'rating_desc') {
        orderBy = { rating: 'desc' };
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Execute queries in parallel
    const [products, total] = await Promise.all([
        prisma.product.findMany({
            where,
            include: {
                category: true,
                variants: true,
                images: {
                    take: 1,
                    orderBy: { id: 'asc' }
                },
                discount: true
            },
            orderBy,
            skip,
            take: limit
        }),
        prisma.product.count({ where })
    ]);

    return {
        products,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasMore: page * limit < total
        }
    };
};

// Get product by ID
export const getProductById = async (id: string) => {
    const product = await prisma.product.findUnique({
        where: { id },
        include: {
            category: true,
            variants: true,
            images: true,
            reviews: {
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true
                        }
                    }
                }
            },
            discount: true
        }
    });

    if (!product) {
        throw new Error('Product not found');
    }

    return product;
};

// Get featured products
export const getFeaturedProducts = async () => {
    const products = await prisma.product.findMany({
        where: { featured: true },
        include: {
            category: true,
            variants: true,
            images: true,
            discount: true
        },
        orderBy: { createdAt: 'desc' },
        take: 8
    });

    return products;
};

// Create product (Admin only)
export const createProduct = async (data: {
    name: string;
    description: string;
    price: number;
    categoryId: string;
    stock: number;
    featured?: boolean;
    lowStockThreshold?: number;
    variants?: any[];
    images?: string[];
    discountId?: string | null;
}) => {
    const { variants, images, ...productData } = data;

    const product = await prisma.product.create({
        data: {
            ...productData,
            reviewCount: 0,
            rating: null,
            variants: variants ? {
                create: variants.map(v => ({
                    attributes: v.attributes,
                    price: v.price,
                    stock: v.stock
                }))
            } : undefined,
            images: images ? {
                create: images.map((url) => ({
                    url
                }))
            } : undefined
        },
        include: {
            category: true,
            variants: true,
            images: true,
            discount: true
        }
    });

    return product;
};

// Update product (Admin only)
export const updateProduct = async (id: string, data: Partial<{
    name: string;
    description: string;
    price: number;
    categoryId: string;
    stock: number;
    featured: boolean;
    lowStockThreshold: number;
    discountId: string | null;
    variants?: any[];
    images?: string[];
}>) => {


    const { variants, images, ...rest } = data as any;
    // Strip fields that shouldn't be passed directly to Prisma update
    // attributes: not in Product model (belongs to variants)
    // category: it's a relation object or string name, not updateable directly via string
    const { attributes, category, ...productData } = rest;

    const updateData: any = { ...productData };

    // Handle Variants Update (Replace all)
    // Handle Variants Update (Replace all)
    if (variants) {
        updateData.variants = {
            deleteMany: {},
            create: variants.map((v: any) => ({
                attributes: v.attributes,
                price: v.price,
                stock: v.stock
            }))
        };
    }

    // Handle Images Update (Replace all)
    if (images) {
        updateData.images = {
            deleteMany: {},
            create: images.map((url: string) => ({
                url
            }))
        };
    }

    const product = await prisma.product.update({
        where: { id },
        data: updateData,
        include: {
            category: true,
            variants: true,
            images: true,
            discount: true
        }
    });

    return product;
};

// Delete product (Admin only)
export const deleteProduct = async (id: string) => {
    await prisma.product.delete({
        where: { id }
    });

    return { message: 'Product deleted successfully' };
};

// Get all categories
export const getAllCategories = async () => {
    const categories = await prisma.category.findMany({
        orderBy: { name: 'asc' }
    });

    return categories;
};

// Create category (Admin only)
export const createCategory = async (name: string) => {
    const category = await prisma.category.create({
        data: { name }
    });

    return category;
};
