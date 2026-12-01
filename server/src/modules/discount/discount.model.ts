
import { z } from "zod";

export const CreateDiscountSchema = z.object({
    code: z.string().min(3, "Code must be at least 3 characters"),
    description: z.string().optional(),
    type: z.enum(["PERCENTAGE", "FIXED"]),
    value: z.number().min(0, "Value must be positive"),
    startDate: z.string().or(z.date()), // Accept string from JSON, convert to date
    endDate: z.string().or(z.date()),
    isActive: z.boolean().default(true),
    productIds: z.array(z.string()).optional(), // Optional list of product IDs to apply to
});

export const UpdateDiscountSchema = CreateDiscountSchema.partial();

export type CreateDiscountInput = z.infer<typeof CreateDiscountSchema>;
export type UpdateDiscountInput = z.infer<typeof UpdateDiscountSchema>;
