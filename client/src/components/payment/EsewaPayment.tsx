import { useState, useRef, useEffect } from 'react';
import { Button } from '../ui/Button';
import api from '../../services/api/apiClient';

interface EsewaPaymentProps {
    orderId: string;
    // onSuccess unused for now as we redirect
    onError?: (message: string) => void;
}

export const EsewaPayment = ({ orderId, onError }: EsewaPaymentProps) => {
    const [loading, setLoading] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);
    const [paymentParams, setPaymentParams] = useState<any>(null);

    const initiatePayment = async () => {
        try {
            setLoading(true);
            const response = await api.post('/payment/initiate', {
                orderId,
                paymentMethod: 'ESEWA'
            });

            // The backend returns { url, params: { ... } }
            setPaymentParams(response.data);

            // We need to wait for state update and render, then submit form
            // handled by useEffect below
        } catch (error: any) {
            setLoading(false);
            console.error("eSewa initiation error:", error);
            if (onError) onError(error.response?.data?.message || 'Failed to initiate eSewa payment');
        }
    };

    useEffect(() => {
        if (paymentParams && formRef.current) {
            formRef.current.submit();
        }
    }, [paymentParams]);

    return (
        <div>
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-white rounded-lg shadow-sm p-1">
                        <img
                            src="https://esewa.com.np/common/images/esewa_logo.png"
                            alt="eSewa"
                            className="w-full h-full object-contain"
                        />
                    </div>
                    <div>
                        <h3 className="font-semibold text-gray-900">Pay with eSewa</h3>
                        <p className="text-sm text-gray-600">You will be redirected to eSewa to complete your payment.</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center text-sm text-gray-600 bg-white p-3 rounded border border-green-100">
                        <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                        Secure payment processing by eSewa
                    </div>
                </div>
            </div>

            <Button
                onClick={initiatePayment}
                className="w-full bg-[#60bb46] hover:bg-[#4ea835] text-white"
                isLoading={loading}
                disabled={loading}
            >
                Pay with eSewa
            </Button>

            {/* Hidden Form for Redirection */}
            {paymentParams && (
                <form
                    action={paymentParams.url}
                    method="POST"
                    ref={formRef}
                    className="hidden"
                >
                    {Object.entries(paymentParams.params).map(([key, value]) => (
                        <input key={key} type="hidden" name={key} value={value as string} />
                    ))}
                </form>
            )}
        </div>
    );
};
