import React, { createContext, useContext, useState, useEffect } from "react";
import { orderService } from "../services/api";

export interface Order {
    id: string;
    userId: string;
    total: number;
    status: string;
    paymentStatus: string;
    paymentMethod: string;
    shippingAddress: any;
    createdAt: string;
    updatedAt: string;
    items?: OrderItem[];
    timeline?: OrderTimeline[];
    returnRequest?: any; // Add returnRequest type
    returns?: any[]; // Add returns type for new backend schema support
    reviews?: any[]; // Add reviews type
}

export interface OrderItem {
    id: string;
    orderId: string;
    productId: string;
    quantity: number;
    price: number;
    // Nested product object (how backend typically returns it)
    product?: {
        name?: string;
        images?: Array<string | { url: string }>;
    };
    // Flattened fields (if backend/service already maps them)
    productName?: string;
    image?: string;
}

export interface OrderTimeline {
    id: string;
    orderId: string;
    status: string;
    note?: string;
    createdAt: string;
}

interface OrdersContextType {
    orders: Order[];
    loading: boolean;
    error: string | null;
    createOrder: (orderData: any) => Promise<string | null>;
    cancelOrder: (orderId: string) => Promise<boolean>;
    requestReturn: (orderId: string, reason: string) => Promise<boolean>;
    getOrderById: (orderId: string) => Order | undefined;
    refreshOrders: () => Promise<void>;
}

const OrdersContext = createContext<OrdersContextType | undefined>(undefined);

export function OrdersProvider({ children }: { children: React.ReactNode }) {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Helper: is this a network/CSRF offline error (not a real server error)?
    const isOfflineError = (err: any): boolean => {
        if (!err.response) return true;
        if (err.response?.status === 403 &&
            (err.response?.data?.error === 'CSRF Validation Failed' ||
             err.response?.data?.message?.toLowerCase().includes('csrf')))
            return true;
        return false;
    };

    // Fetch user orders from API
    const refreshOrders = async () => {
        setLoading(true);
        setError(null);
        try {
            const fetchedOrders = await orderService.getUserOrders();
            setOrders(fetchedOrders);
        } catch (err: any) {
            if (isOfflineError(err)) {
                // Backend offline — stay silent, show empty orders list
                console.warn("Orders API unavailable (backend offline).");
            } else if (err.response?.status === 401) {
                // Not logged in — silent, expected
            } else {
                // Real backend error — show it
                setError(err.response?.data?.message || err.message || "Failed to load orders");
                console.error("Failed to fetch orders:", err);
            }
        } finally {
            setLoading(false);
        }
    };

    // Fetch orders on mount if user is authenticated
    // Note: Authentication is handled by AuthContext via httpOnly cookies
    useEffect(() => {
        // Orders will be fetched when needed by components
        // The refreshOrders function is called explicitly when needed
    }, []);

    const createOrder = async (orderData: {
        items: { productId: string; quantity: number }[];
        shippingAddress: any;
        paymentMethod: any;
    }): Promise<string | null> => {
        try {
            const order = await orderService.createOrder(orderData);
            setOrders(prev => [order, ...prev]);
            return order.id;
        } catch (error: any) {
            console.error("Failed to create order:", error);
            setError(error.message || "Failed to create order");
            return null;
        }
    };

    const cancelOrder = async (orderId: string): Promise<boolean> => {
        try {
            await orderService.cancelOrder(orderId);
            await refreshOrders();
            return true;
        } catch (error: any) {
            console.error("Failed to cancel order:", error);
            if (!isOfflineError(error)) {
                setError(error.response?.data?.message || error.message || "Failed to cancel order");
            }
            return false;
        }
    };

    const requestReturn = async (orderId: string, reason: string): Promise<boolean> => {
        try {
            await orderService.requestReturn(orderId, reason);
            await refreshOrders();
            return true;
        } catch (error: any) {
            console.error("Failed to request return:", error);
            if (!isOfflineError(error)) {
                setError(error.response?.data?.message || error.message || "Failed to request return");
            }
            return false;
        }
    };

    const getOrderById = (orderId: string): Order | undefined => {
        return orders.find(o => o.id === orderId);
    };

    return (
        <OrdersContext.Provider
            value={{
                orders,
                loading,
                error,
                createOrder,
                cancelOrder,
                requestReturn,
                getOrderById,
                refreshOrders,
            }}
        >
            {children}
        </OrdersContext.Provider>
    );
}

export function useOrders() {
    const context = useContext(OrdersContext);
    if (context === undefined) {
        throw new Error("useOrders must be used within an OrdersProvider");
    }
    return context;
}
