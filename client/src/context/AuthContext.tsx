import React, { createContext, useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Address } from "../types/Address";
import { authService, cartAPI } from "../services/api";
import { localRegister, localLogin, localGetMe, localLogout } from "../data/localAuth";

export interface User {
    id: string;
    firstName: string;
    lastName: string;
    name: string; // Deprecated but might be sent by backend still
    email: string;
    role: "CUSTOMER" | "ADMIN";
    profilePicture?: string;
    addresses?: Address[];
    createdAt?: string;
}

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (email: string, password: string, redirectTo?: string | null) => Promise<boolean>;
    signup: (firstName: string, lastName: string, email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    resetPassword: (email: string) => Promise<boolean>;
    confirmPasswordReset: (token: string, newPassword: string) => Promise<boolean>;
    changePassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
    updateProfile: (data: { firstName?: string; lastName?: string; name?: string; email?: string; profilePicture?: string; addresses?: Address[] }) => Promise<boolean>;
    refreshUser: () => Promise<void>;
    isAuthenticated: boolean;
    isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper: returns true when the error means "backend is not reachable or CSRF failed due to offline"
function isOfflineError(error: any): boolean {
    // No response at all = network error (server down)
    if (!error.response) return true;
    // 403 with CSRF message = CSRF fetch failed because server was unreachable
    if (
        error.response?.status === 403 &&
        (error.response?.data?.error === 'CSRF Validation Failed' ||
         error.response?.data?.message?.includes('CSRF') ||
         error.response?.data?.message?.includes('csrf'))
    ) return true;
    return false;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    // Initialize user on mount - check if cookie exists by calling /me
    useEffect(() => {
        const initializeAuth = async () => {
            try {
                // Try the real backend first
                const { user } = await authService.getMe();
                setUser(user);
            } catch (error: any) {
                if (error.response && !isOfflineError(error)) {
                    // Got a real 401 from server = not logged in
                    setUser(null);
                } else {
                    // Backend unreachable or CSRF failed — fall back to local session
                    console.warn("Backend unreachable. Checking local session...");
                    const localUser = localGetMe();
                    setUser(localUser as any);
                }
            } finally {
                setLoading(false);
            }
        };

        initializeAuth();
    }, []);

    const signup = async (firstName: string, lastName: string, email: string, password: string): Promise<void> => {
        try {
            // Server sets httpOnly cookie and returns user
            const { user } = await authService.register({ firstName, lastName, email, password });
            setUser(user);
        } catch (error: any) {
            console.error("Signup failed:", error);
            if (isOfflineError(error)) {
                // Backend offline or CSRF failed — register locally
                console.warn("Backend offline. Registering user locally.");
                const localUser = localRegister({ firstName, lastName, email, password });
                setUser(localUser as any);
                return;
            }
            throw error;
        }
    };

    const login = async (email: string, password: string, redirectTo?: string | null): Promise<boolean> => {
        try {
            // Server sets httpOnly cookie and returns user
            const { user } = await authService.login(email, password);
            setUser(user);

            // Get local cart for merge
            const localCart = localStorage.getItem("cart");
            if (localCart) {
                try {
                    const cartItems = JSON.parse(localCart);
                    const itemsToMerge = cartItems.map((item: any) => ({
                        productId: item.id,
                        variantId: item.selectedVariant?.id || undefined,
                        quantity: item.quantity
                    }));
                    if (itemsToMerge.length > 0) {
                        await cartAPI.mergeCart(itemsToMerge);
                    }
                    localStorage.removeItem("cart");
                } catch (error) {
                    console.error("Failed to merge cart:", error);
                    localStorage.removeItem("cart");
                }
            }

            if (!redirectTo) {
                navigate(user.role === "ADMIN" ? "/admin" : "/");
            }
            return true;
        } catch (error: any) {
            console.error("Login failed:", error);
            if (isOfflineError(error)) {
                // Backend offline or CSRF failed — try local login
                console.warn("Backend offline. Attempting local login.");
                try {
                    const localUser = localLogin(email, password);
                    setUser(localUser as any);
                    if (!redirectTo) {
                        navigate(localUser.role === "ADMIN" ? "/admin" : "/");
                    }
                    return true;
                } catch (localError: any) {
                    // Wrong credentials even in local store
                    return false;
                }
            }
            // Real 401 from backend = wrong credentials
            return false;
        }
    };

    const logout = async () => {
        try {
            // Call logout endpoint to clear httpOnly cookie
            await authService.logout();
        } catch (error) {
            console.error("Logout error:", error);
        }

        // Clear user state, local session, and local storage
        setUser(null);
        localLogout();
        localStorage.removeItem("cart");

        // Force page reload to reset all context states
        window.location.href = "/";
    };

    const resetPassword = async (email: string): Promise<boolean> => {
        try {
            await authService.requestPasswordReset(email);
            // alert(`Password reset link sent to ${email}`);
            return true;
        } catch (error: any) {
            console.error("Password reset request failed:", error);
            // Even if it fails, for security we might want to return true or handle it in UI
            // But if it's a network error, false is appropriate
            return false;
        }
    };

    const confirmPasswordReset = async (token: string, newPassword: string): Promise<boolean> => {
        try {
            await authService.resetPassword(token, newPassword);
            return true;
        } catch (error: any) {
            console.error("Password reset confirmation failed:", error);
            return false;
        }
    };

    const changePassword = async (oldPassword: string, newPassword: string): Promise<boolean> => {
        try {
            await authService.changePassword(oldPassword, newPassword);
            return true;
        } catch (error: any) {
            console.error("Password change failed:", error);
            return false;
        }
    };

    const updateProfile = async (data: { firstName?: string; lastName?: string; name?: string; email?: string; profilePicture?: string; addresses?: Address[] }): Promise<boolean> => {
        try {
            const { user: updatedUser } = await authService.updateProfile(data);
            setUser(updatedUser);
            return true;
        } catch (error: any) {
            console.error("Profile update failed:", error);
            return false;
        }
    };

    const refreshUser = async (): Promise<void> => {
        try {
            const { user } = await authService.getMe();
            setUser(user);
        } catch (error) {
            // Token invalid, logout
            await logout();
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                signup,
                logout,
                resetPassword,
                confirmPasswordReset,
                changePassword,
                updateProfile,
                refreshUser,
                isAuthenticated: !!user,
                get isAdmin() {
                    return user?.role === "ADMIN";
                },
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
