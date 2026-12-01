import apiClient from './apiClient';

export const adminService = {
    // Get all users (paginated, searchable)
    getUsers: async (params?: {
        page?: number;
        limit?: number;
        search?: string;
    }) => {
        const response = await apiClient.get('/admin/users', { params });
        return response.data;
    },

    // Update user role
    updateUserRole: async (userId: string, role: 'CUSTOMER' | 'ADMIN') => {
        const response = await apiClient.put(`/admin/users/${userId}/role`, { role });
        return response.data;
    },

    // Delete user
    deleteUser: async (userId: string) => {
        const response = await apiClient.delete(`/admin/users/${userId}`);
        return response.data;
    },

    // Get order statistics
    getOrderStats: async () => {
        const response = await apiClient.get('/admin/orders/stats');
        return response.data.stats;
    },

    // Bulk import products from CSV
    importProducts: async (products: any[]) => {
        const response = await apiClient.post('/admin/products/import', { products });
        return response.data;
    },

    // Get all orders (admin view)
    getAllOrders: async (params?: {
        page?: number;
        limit?: number;
        status?: string;
    }) => {
        const response = await apiClient.get('/orders/admin/all', { params });
        return response.data;
    },

    // Get specific order by ID
    getOrderById: async (orderId: string) => {
        // Using the general order endpoint which supports admin access
        const response = await apiClient.get(`/orders/${orderId}`);
        return response.data;
    },

    // Update order status
    updateOrderStatus: async (orderId: string, status: string, note?: string) => {
        const response = await apiClient.patch(`/orders/admin/${orderId}/status`, { status, note });
        return response.data;
    },

    // Discounts
    createDiscount: async (data: any) => {
        const response = await apiClient.post('/discounts', data);
        return response.data;
    },

    getDiscounts: async () => {
        const response = await apiClient.get('/discounts');
        return response.data;
    },

    updateDiscount: async (id: string, data: any) => {
        const response = await apiClient.put(`/discounts/${id}`, data);
        return response.data;
    },

    deleteDiscount: async (id: string) => {
        const response = await apiClient.delete(`/discounts/${id}`);
        return response.data;
    },
};
