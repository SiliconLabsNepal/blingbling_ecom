
import prisma from '../../utils/prisma';
import { Product } from '@prisma/client';

export const createProduct = async (
    data: any,
    imageUrls: string[]
) => {
    const { name, description, price, categoryId, variants } = data;

    // Convert price to float
    const parsedPrice = parseFloat(price);

    return await prisma.product.create({
        data: {
            name,
            description,
            price: parsedPrice,
            categoryId,
            images: {
                create: imageUrls.map((url) => ({ url })),
            },
            variants: {
                create: variants ? JSON.parse(variants) : [],
            },
        },
        include: {
            images: true,
            variants: true,
            category: true,
        },
    });
};

export const getProducts = async (query: any) => {
    const { category, search, sort } = query;
    const page = parseInt(query.page as string) || 1;
    const limit = parseInt(query.limit as string) || 12;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (category) {
        // Handle category name or ID?
        // Assuming we might receive category Name sometimes, but usually ID.
        // If frontend sends 'Cosmetics', we need to check if that's an ID or Name.
        // Prisma where categoryId = ... expects ID.
        // If we want to support name search, we might need relation filter.
        // Let's assume ID for now or check Shop.tsx usage. Shop.tsx sends strings from `defaultCategories`.
        // `product.controller.ts` passes `req.query`.
        // `Shop.tsx` sends category names (e.g. "Cosmetics").
        // So we need to query by Category Name on the relation.
        where.category = {
            name: {
                equals: category,
                mode: 'insensitive' // Optional: if we want case insensitivity
            }
        };
    }

    if (search) {
        where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
        ];
    }

    const orderBy: any = {};
    if (sort === 'price_asc') orderBy.price = 'asc';
    if (sort === 'price_desc') orderBy.price = 'desc';
    if (sort === 'newest') orderBy.createdAt = 'desc';
    if (sort === 'rating_desc') orderBy.rating = 'desc';

    const [products, total] = await Promise.all([
        prisma.product.findMany({
            where,
            orderBy,
            skip,
            take: limit,
            include: {
                images: true,
                category: true,
                variants: true,
            },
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

export const getProductById = async (id: string) => {
    return await prisma.product.findUnique({
        where: { id },
        include: {
            images: true,
            variants: true,
            category: true,
            reviews: { // Include reviews
                include: { user: { select: { name: true } } },
            },
        },
    });
};

export const updateProduct = async (id: string, data: any) => {
    // basic update
    return await prisma.product.update({
        where: { id },
        data,
    });
};

export const deleteProduct = async (id: string) => {
    return await prisma.product.delete({
        where: { id },
    });
};

export const getCategories = async () => {
    return await prisma.category.findMany();
};

export const createCategory = async (name: string) => {
    return await prisma.category.create({ data: { name } });
}
