
import prisma from "../../utils/prisma";
import { CreateDiscountInput, UpdateDiscountInput } from "./discount.model";

export const createDiscount = async (data: CreateDiscountInput) => {
    const { productIds, ...discountData } = data;

    // Create discount and optionally connect products
    const discount = await prisma.discount.create({
        data: {
            ...discountData,
            products: productIds ? {
                connect: productIds.map(id => ({ id }))
            } : undefined
        },
        include: {
            products: true
        }
    });

    return discount;
};

export const getAllDiscounts = async () => {
    return prisma.discount.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            _count: {
                select: { products: true }
            }
        }
    });
};

export const getActiveDiscounts = async () => {
    const now = new Date();
    return prisma.discount.findMany({
        where: {
            isActive: true,
            startDate: { lte: now },
            endDate: { gte: now }
        }
    });
};

export const updateDiscount = async (id: string, data: UpdateDiscountInput) => {
    const { productIds, ...discountData } = data;

    return prisma.discount.update({
        where: { id },
        data: {
            ...discountData,
            products: productIds ? {
                set: productIds.map(id => ({ id })) // 'set' replaces all existing connections
            } : undefined
        },
        include: {
            products: true
        }
    });
};

export const deleteDiscount = async (id: string) => {
    return prisma.discount.delete({
        where: { id }
    });
};
