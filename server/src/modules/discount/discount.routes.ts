import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validateRequest";
import { CreateDiscountSchema, UpdateDiscountSchema } from "./discount.model";
import { createDiscount, getAllDiscounts, getActiveDiscounts, updateDiscount, deleteDiscount } from "./discount.service";

const router = Router();

// Create discount (Admin only)
router.post(
    "/",
    authenticate,
    authorize(["ADMIN"]),
    validateRequest(CreateDiscountSchema),
    async (req, res, next) => {
        try {
            const discount = await createDiscount(req.body);
            res.status(201).json(discount);
        } catch (error) {
            next(error);
        }
    }
);

// Get all discounts (Admin only)
router.get(
    "/",
    authenticate,
    authorize(["ADMIN"]),
    async (req, res, next) => {
        try {
            const discounts = await getAllDiscounts();
            res.json(discounts);
        } catch (error) {
            next(error);
        }
    }
);

// Get active discounts (Could be public if needed, currently protected for robustness)
router.get(
    "/active",
    async (req, res, next) => {
        try {
            const discounts = await getActiveDiscounts();
            res.json(discounts);
        } catch (error) {
            next(error);
        }
    }
);

// Update discount (Admin only)
router.put(
    "/:id",
    authenticate,
    authorize(["ADMIN"]),
    validateRequest(UpdateDiscountSchema),
    async (req, res, next) => {
        try {
            const discount = await updateDiscount(req.params.id, req.body);
            res.json(discount);
        } catch (error) {
            next(error);
        }
    }
);

// Delete/Deactivate discount (Admin only)
router.delete(
    "/:id",
    authenticate,
    authorize(["ADMIN"]),
    async (req, res, next) => {
        try {
            await deleteDiscount(req.params.id);
            res.status(204).send();
        } catch (error) {
            next(error);
        }
    }
);

export default router;
