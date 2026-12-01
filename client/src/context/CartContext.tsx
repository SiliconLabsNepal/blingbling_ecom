import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { cartAPI, AddToCartInput } from "../services/api";

export interface ProductAttribute {
    name: string;
    values: string[];
}

export interface ProductVariant {
    id: string;
    attributes: { [key: string]: string }; //  e.g. { "Size": "M", "Color": "Red" }
    price: number;  // Variant-specific price
    stock: number;
}

export interface Category {
    id: string;
    name: string;
}

export interface Discount {
    id: string;
    code: string;
    description?: string;
    type: 'PERCENTAGE' | 'FIXED';
    value: number;
    startDate: string;
    endDate: string;
    isActive: boolean;
}

export interface Product {
    id: string;
    name: string;
    price: number;  // Base price
    category: string | Category;  // Category name for display or Category object
    categoryId: string;  // Backend uses categoryId as UUID
    image: string;  // Main image
    images?: string[];  // Multiple images for gallery
    description: string;
    rating?: number;  // Average rating
    reviewCount?: number;  // Number of reviews
    stock?: number;  // Available quantity
    lowStockThreshold?: number;  // Threshold for low stock warning
    featured?: boolean;  // Featured product flag
    attributes?: ProductAttribute[];
    variants?: ProductVariant[];
    discount?: Discount;
}

export interface CartItem extends Product {
    cartItemId?: string; // Database ID of the cart item relation
    quantity: number;
    selectedVariant?: ProductVariant;
}

interface CartContextType {
    items: CartItem[];
    addToCart: (product: Product, variant?: ProductVariant) => Promise<void>;
    removeFromCart: (productId: string, variantId?: string) => Promise<void>;
    updateQuantity: (productId: string, quantity: number, variantId?: string) => Promise<void>;
    clearCart: () => Promise<void>;
    total: number;
    itemCount: number;
    lastAddedItem: CartItem | null;
    clearLastAddedItem: () => void;
    loading: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
    const [items, setItems] = useState<CartItem[]>([]);
    const [lastAddedItem, setLastAddedItem] = useState<CartItem | null>(null);
    const [loading, setLoading] = useState(false);
    const { user, isAuthenticated } = useAuth();

    // ── localStorage helpers (per-user key so accounts don't share carts) ───────
    const cartKey = user ? `cart_${user.id}` : "cart_guest";

    const saveCartLocally = (cartItems: CartItem[]) => {
        localStorage.setItem(cartKey, JSON.stringify(cartItems));
    };

    const loadCartLocally = (): CartItem[] => {
        try { return JSON.parse(localStorage.getItem(cartKey) || "[]"); }
        catch { return []; }
    };

    // Helper: is this a network/CSRF offline error (not a real server error)?
    const isOffline = (error: any): boolean => {
        if (!error.response) return true;
        if (error.response?.status === 403 &&
            (error.response?.data?.error === 'CSRF Validation Failed' ||
             error.response?.data?.message?.toLowerCase().includes('csrf')))
            return true;
        return false;
    };
    // ─────────────────────────────────────────────────────────────────────────

    // Load cart on mount and when auth changes
    useEffect(() => {
        const loadCart = async () => {
            if (isAuthenticated && user) {
                // Try API first for authenticated users
                try {
                    setLoading(true);
                    const response = await cartAPI.getCart();
                    const transformedItems: CartItem[] = response.cart.items.map(item => ({
                        cartItemId: item.id,
                        id: item.productId,
                        name: item.product.name,
                        price: item.product.price,
                        category: '',
                        categoryId: item.product.categoryId || '',
                        image: item.product.images[0]?.url || '',
                        images: item.product.images.map(img => img.url),
                        description: item.product.description,
                        stock: item.product.stock,
                        quantity: item.quantity,
                        selectedVariant: item.variantId ? item.product.variants.find(v => v.id === item.variantId) : undefined,
                        variants: item.product.variants,
                        discount: item.product.discount
                    }));
                    setItems(transformedItems);
                } catch (error) {
                    // Backend offline — load from localStorage
                    console.warn('Cart API unavailable, loading from localStorage');
                    setItems(loadCartLocally());
                } finally {
                    setLoading(false);
                }
            } else {
                // Anonymous user — always use localStorage
                setItems(loadCartLocally());
            }
        };

        loadCart();
    }, [isAuthenticated, user]);

    // Always keep localStorage in sync with cart state
    useEffect(() => {
        if (items.length > 0 || localStorage.getItem(cartKey)) {
            saveCartLocally(items);
        }
    }, [items, cartKey]);

    // ── Shared local add logic (used both for anonymous and offline-authenticated) ──
    const addLocalItem = (product: Product, variant?: ProductVariant) => {
        const stock = variant ? variant.stock : (product.stock ?? Infinity);
        setItems((prev) => {
            const existing = prev.find((item) =>
                item.id === product.id &&
                item.selectedVariant?.id === variant?.id
            );

            if (existing) {
                if (existing.quantity >= stock) {
                    console.warn(`Cannot add more ${product.name}: only ${stock} available`);
                    return prev;
                }
                const updated = prev.map((item) =>
                    (item.id === product.id && item.selectedVariant?.id === variant?.id)
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
                const updatedItem = updated.find((item) => item.id === product.id && item.selectedVariant?.id === variant?.id);
                if (updatedItem) setLastAddedItem(updatedItem);
                return updated;
            }

            const price = variant ? variant.price : product.price;
            const newItem: CartItem = {
                ...product,
                price,
                quantity: 1,
                selectedVariant: variant
            };
            setLastAddedItem(newItem);
            return [...prev, newItem];
        });
    };

    const addToCart = async (product: Product, variant?: ProductVariant) => {
        const stock = variant ? variant.stock : (product.stock ?? Infinity);

        if (stock === 0) {
            console.warn(`Cannot add ${product.name} to cart: out of stock`);
            return;
        }

        if (isAuthenticated) {
            // Try database cart first
            try {
                setLoading(true);
                const input: AddToCartInput = {
                    productId: product.id,
                    variantId: variant?.id,
                    quantity: 1
                };
                const response = await cartAPI.addToCart(input);

                // Transform and update local state
                const transformedItems: CartItem[] = response.cart.items.map(item => ({
                    cartItemId: item.id,
                    id: item.productId,
                    name: item.product.name,
                    price: item.product.price,
                    category: '',
                    categoryId: item.product.categoryId || '',
                    image: item.product.images[0]?.url || '',
                    images: item.product.images.map(img => img.url),
                    description: item.product.description,
                    stock: item.product.stock,
                    quantity: item.quantity,
                    selectedVariant: item.variantId ? item.product.variants.find(v => v.id === item.variantId) : undefined,
                    variants: item.product.variants,
                    discount: item.product.discount
                }));
                setItems(transformedItems);

                const addedItem = transformedItems.find(item =>
                    item.id === product.id && item.selectedVariant?.id === variant?.id
                );
                if (addedItem) setLastAddedItem(addedItem);
            } catch (error: any) {
                if (isOffline(error)) {
                    // Backend offline — fall back to localStorage
                    console.warn('Cart API offline, adding locally');
                    addLocalItem(product, variant);
                } else {
                    console.error('Failed to add to cart:', error);
                }
            } finally {
                setLoading(false);
            }
        } else {
            // Anonymous user — always localStorage
            addLocalItem(product, variant);
        }
    };

    const removeFromCart = async (productId: string, variantId?: string) => {
        // Always do optimistic local remove first
        setItems(prev => prev.filter(i =>
            !(i.id === productId && i.selectedVariant?.id === variantId)
        ));

        if (isAuthenticated) {
            const item = items.find(i => i.id === productId && i.selectedVariant?.id === variantId);
            if (!item) return;

            try {
                setLoading(true);
                if (item.cartItemId) {
                    await cartAPI.removeFromCart(item.cartItemId);
                }
            } catch (error: any) {
                if (isOffline(error)) {
                    // Already removed locally — keep it removed
                    console.warn('Cart API offline, item removed locally only');
                } else {
                    // Real backend error — revert the optimistic remove
                    console.error('Failed to remove from cart:', error);
                    setItems(prev => [...prev, item]);
                }
            } finally {
                setLoading(false);
            }
        }
    };

    const updateQuantity = async (productId: string, quantity: number, variantId?: string) => {
        if (quantity < 1) return;

        const item = items.find((item) => item.id === productId && item.selectedVariant?.id === variantId);
        if (!item) return;

        const stock = item.selectedVariant ? item.selectedVariant.stock : (item.stock ?? Infinity);
        const newQuantity = Math.min(quantity, stock);

        // Always optimistic update
        setItems((prev) =>
            prev.map((i) =>
                (i.id === productId && i.selectedVariant?.id === variantId)
                    ? { ...i, quantity: newQuantity }
                    : i
            )
        );

        if (isAuthenticated && item.cartItemId) {
            try {
                await cartAPI.updateCartItem(item.cartItemId, newQuantity);
            } catch (error: any) {
                if (isOffline(error)) {
                    // Already updated locally — keep the new quantity
                    console.warn('Cart API offline, quantity updated locally only');
                } else {
                    // Real backend error — revert to old quantity
                    console.error('Failed to update quantity:', error);
                    setItems((prev) =>
                        prev.map((i) =>
                            (i.id === productId && i.selectedVariant?.id === variantId)
                                ? { ...i, quantity: item.quantity }
                                : i
                        )
                    );
                }
            }
        }
    };

    const clearCart = async () => {
        setItems([]);
        localStorage.removeItem(cartKey);

        if (isAuthenticated) {
            try {
                setLoading(true);
                await cartAPI.clearCart();
            } catch (error: any) {
                if (isOffline(error)) {
                    console.warn('Cart API offline, cart cleared locally only');
                } else {
                    console.error('Failed to clear cart on server:', error);
                }
            } finally {
                setLoading(false);
            }
        }
    };

    const clearLastAddedItem = () => setLastAddedItem(null);

    const total = items.reduce((sum, item) => {
        const price = item.price;
        const discountStart = item.discount?.startDate ? new Date(item.discount.startDate) : new Date(0);
        const discountEnd = item.discount?.endDate ? new Date(item.discount.endDate) : new Date(0);
        const now = new Date();

        let finalPrice = price;
        if (item.discount && item.discount.isActive && now >= discountStart && now <= discountEnd) {
            if (item.discount.type === 'PERCENTAGE') {
                finalPrice = price - (price * item.discount.value / 100);
            } else {
                finalPrice = price - item.discount.value;
            }
        }
        return sum + finalPrice * item.quantity;
    }, 0);

    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <CartContext.Provider
            value={{
                items,
                addToCart,
                removeFromCart,
                updateQuantity,
                clearCart,
                total,
                itemCount,
                lastAddedItem,
                clearLastAddedItem,
                loading,
            }}
        >
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    const context = useContext(CartContext);
    if (context === undefined) {
        throw new Error("useCart must be used within a CartProvider");
    }
    return context;
}
