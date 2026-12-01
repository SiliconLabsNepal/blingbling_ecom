import apiClient from './apiClient';

export const authService = {
    // Register new user
    register: async (data: { firstName: string; lastName: string; email: string; password: string }) => {
        const response = await apiClient.post('/auth/register', data);
        return response.data;
    },

    // Login user
    login: async (email: string, password: string) => {
        const response = await apiClient.post('/auth/login', { email, password });
        return response.data;
    },

    // Get current user profile
    getMe: async () => {
        const response = await apiClient.get('/auth/me');
        return response.data;
    },

    // Update user profile
    updateProfile: async (data: {
        firstName?: string;
        lastName?: string;
        name?: string;
        email?: string;
        profilePicture?: string;
        addresses?: any[];
    }) => {
        const response = await apiClient.put('/auth/profile', data);
        return response.data;
    },

    // Upload profile picture
    uploadProfilePicture: async (file: File) => {
        const formData = new FormData();
        formData.append('profilePicture', file);

        const response = await apiClient.post('/auth/profile/picture', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },

    // Delete profile picture
    deleteProfilePicture: async () => {
        const response = await apiClient.delete('/auth/profile/picture');
        return response.data;
    },

    // Change password
    changePassword: async (oldPassword: string, newPassword: string) => {
        const response = await apiClient.put('/auth/password', { oldPassword, newPassword });
        return response.data;
    },

    // Logout user (clears httpOnly cookie)
    logout: async () => {
        const response = await apiClient.post('/auth/logout');
        return response.data;
    },

    // Request account deletion OTP
    requestDeletionOTP: async () => {
        const response = await apiClient.post('/auth/request-deletion');
        return response.data;
    },

    // Delete user account with OTP
    deleteAccount: async (otp: string) => {
        const response = await apiClient.delete('/auth/me', { data: { otp } });
        return response.data;
    },

    // Request password reset
    requestPasswordReset: async (email: string) => {
        const response = await apiClient.post('/auth/forgot-password', { email });
        return response.data;
    },

    // Reset password
    resetPassword: async (token: string, newPassword: string) => {
        const response = await apiClient.post('/auth/reset-password', { token, newPassword });
        return response.data;
    },

    // Address management
    getAddresses: async () => {
        const response = await apiClient.get('/auth/addresses');
        return response.data;
    },

    createAddress: async (data: {
        street: string;
        city: string;
        state: string;
        zip: string;
        country: string;
        latitude?: number;
        longitude?: number;
        isDefault?: boolean;
    }) => {
        const response = await apiClient.post('/auth/addresses', data);
        return response.data;
    },

    updateAddress: async (id: string, data: {
        street?: string;
        city?: string;
        state?: string;
        zip?: string;
        country?: string;
        latitude?: number;
        longitude?: number;
        isDefault?: boolean;
    }) => {
        const response = await apiClient.put(`/auth/addresses/${id}`, data);
        return response.data;
    },

    deleteAddress: async (id: string) => {
        const response = await apiClient.delete(`/auth/addresses/${id}`);
        return response.data;
    },

    setDefaultAddress: async (id: string) => {
        const response = await apiClient.patch(`/auth/addresses/${id}/default`);
        return response.data;
    },
};
