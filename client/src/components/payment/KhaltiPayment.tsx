import { useState } from 'react';
import { Button } from '../ui/Button';
import api from '../../services/api/apiClient';

interface KhaltiPaymentProps {
    orderId: string;
    // onSuccess unused for now as we redirect
    onError?: (message: string) => void;
}

export const KhaltiPayment = ({ orderId, onError }: KhaltiPaymentProps) => {
    const [loading, setLoading] = useState(false);

    const initiatePayment = async () => {
        try {
            setLoading(true);
            const response = await api.post('/payment/initiate', {
                orderId,
                paymentMethod: 'KHALTI'
            });

            // The backend returns { pidx, payment_url, params: { ... } }
            if (response.data.payment_url) {
                window.location.href = response.data.payment_url;
            } else {
                throw new Error('Khalti payment URL not found');
            }
        } catch (error: any) {
            setLoading(false);
            console.error("Khalti initiation error:", error);
            if (onError) onError(error.response?.data?.message || 'Failed to initiate Khalti payment');
        }
    };

    return (
        <div>
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 mb-6">
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-white rounded-lg shadow-sm p-1 flex items-center justify-center">
                        <img
                            src="https://khalti.com/static/img/logo1.png"
                            alt="Khalti"
                            className="w-full h-full object-contain"
                        />
                    </div>
                    <div>
                        <h3 className="font-semibold text-gray-900">Pay with Khalti</h3>
                        <p className="text-sm text-gray-600">You will be redirected to Khalti to complete your payment.</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center text-sm text-gray-600 bg-white p-3 rounded border border-purple-100">
                        <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                        Secure payment processing by Khalti
                    </div>
                </div>
            </div>

            <Button
                onClick={initiatePayment}
                className="w-full bg-[#5C2D91] hover:bg-[#4a2375] text-white"
                isLoading={loading}
                disabled={loading}
            >
                Pay with Khalti
            </Button>
        </div>
    );
};
