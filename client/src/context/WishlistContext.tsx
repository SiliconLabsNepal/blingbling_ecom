import React, { createContext, useContext, useState, useEffect } from "react";
import { Product } from "./CartContext";
import { useAuth } from "./AuthContext";
import { wishlistService } from "../services/api/wishlistService";




// ── localStorage helpers (per-user key so accounts don't share wishlists) ────
function getWishlistKey(userId?: string): string {
    return userId ? `local_wishlist_${userId}` : "local_wishlist_guest";
}

function getLocalWishlist(userId?: string): Product[] {
    try { return JSON.parse(localStorage.getItem(getWishlistKey(userId)) || "[]"); }
    catch { return []; }
}
function saveLocalWishlist(items: Product[], userId?: string): void {
    localStorage.setItem(getWishlistKey(userId), JSON.stringify(items));
}
// ─────────────────────────────────────────────────────────────────────────────

interface WishlistContextType {
    wishlist: Product[];
    addToWishlist: (product: Product) => Promise<void>;
    removeFromWishlist: (productId: string) => Promise<void>;
    isInWishlist: (productId: string) => boolean;
    clearWishlist: () => Promise<void>;
    loading: boolean;
    error: string | null;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    const [wishlist, setWishlist] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Load wishlist on user login
    useEffect(() => {
        if (user) {
            loadWishlist();
        } else {
            setWishlist([]);
        }
    }, [user]);

    const loadWishlist = async () => {
        if (!user) return;
        setLoading(true);
        setError(null);
        try {
            const data = await wishlistService.getWishlist();
            setWishlist(data);
        } catch (err: any) {
            // Backend offline — fall back to localStorage
            console.warn("Wishlist API unavailable, using local wishlist.");
            const local = getLocalWishlist(user?.id);
            setWishlist(local);
            setError(null); // don't show error — local data is available
        } finally {
            setLoading(false);
        }
    };

    const addToWishlist = async (product: Product) => {
        if (!user) {
            setError('Please login to add items to wishlist');
            return;
        }
        setError(null);
        // Optimistic local update first
        setWishlist((prev) => {
            if (prev.some((item) => item.id === product.id)) return prev;
            const updated = [...prev, product];
            saveLocalWishlist(updated);
            return updated;
        });
        try {
            await wishlistService.addToWishlist(product.id);
        } catch (err: any) {
            // Backend offline — local update already applied, that's fine
            if (err.response) {
                // Real backend error — revert
                setWishlist((prev) => {
                    const reverted = prev.filter(i => i.id !== product.id);
                    saveLocalWishlist(reverted);
                    return reverted;
                });
                const errorMessage = err.response?.data?.error || err.message || 'Failed to add to wishlist';
                setError(errorMessage);
                throw err;
            }
            console.warn("Wishlist add saved locally (backend offline).");
        }
    };

    const removeFromWishlist = async (productId: string) => {
        if (!user) return;
        setError(null);
        // Optimistic local update
        setWishlist((prev) => {
            const updated = prev.filter((item) => item.id !== productId);
            saveLocalWishlist(updated);
            return updated;
        });
        try {
            await wishlistService.removeFromWishlist(productId);
        } catch (err: any) {
            if (err.response) {
                // Real error — revert by reloading
                loadWishlist();
                setError(err.message || 'Failed to remove from wishlist');
                throw err;
            }
            console.warn("Wishlist remove saved locally (backend offline).");
        }
    };

    const isInWishlist = (productId: string) => {
        return wishlist.some((item) => item.id === productId);
    };

    const clearWishlist = async () => {
        if (!user) return;
        setError(null);
        setWishlist([]);
        saveLocalWishlist([]);
        try {
            await wishlistService.clearWishlist();
        } catch (err: any) {
            if (err.response) {
                loadWishlist(); // revert on real error
                setError(err.message || 'Failed to clear wishlist');
                throw err;
            }
            console.warn("Wishlist cleared locally (backend offline).");
        }
    };

    return (
        <WishlistContext.Provider
            value={{
                wishlist,
                addToWishlist,
                removeFromWishlist,
                isInWishlist,
                clearWishlist,
                loading,
                error,
            }}
        >
            {children}
        </WishlistContext.Provider>
    );
}

export function useWishlist() {
    const context = useContext(WishlistContext);
    if (context === undefined) {
        throw new Error("useWishlist must be used within a WishlistProvider");
    }
    return context;
}
