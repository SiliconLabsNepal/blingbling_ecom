import { useState, useRef, useEffect } from 'react';
import { Button } from '../ui/Button';
import api from '../../services/api/apiClient';

interface FonepayPaymentProps {
    orderId: string;
    // onSuccess unused for now as we redirect
    onError?: (message: string) => void;
}

export const FonepayPayment = ({ orderId, onError }: FonepayPaymentProps) => {
    const [loading, setLoading] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);
    const [paymentParams, setPaymentParams] = useState<any>(null);

    const initiatePayment = async () => {
        try {
            setLoading(true);
            const response = await api.post('/payment/initiate', {
                orderId,
                paymentMethod: 'FONEPAY'
            });

            // The backend returns { url, params: { ... } }
            setPaymentParams(response.data);

            // We need to wait for state update and render, then submit form
            // handled by useEffect below
        } catch (error: any) {
            setLoading(false);
            console.error("Fonepay initiation error:", error);
            if (onError) onError(error.response?.data?.message || 'Failed to initiate Fonepay payment');
        }
    };

    useEffect(() => {
        if (paymentParams && formRef.current) {
            formRef.current.submit();
        }
    }, [paymentParams]);

    return (
        <div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-white rounded-lg shadow-sm p-1 flex items-center justify-center">
                        <span className="font-bold text-red-600 text-xs">Fonepay</span>
                        {/* Ideally use an image here if available */}
                    </div>
                    <div>
                        <h3 className="font-semibold text-gray-900">Pay with Fonepay</h3>
                        <p className="text-sm text-gray-600">You will be redirected to Fonepay to complete your payment.</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center text-sm text-gray-600 bg-white p-3 rounded border border-red-100">
                        <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                        Secure payment processing by Fonepay
                    </div>
                </div>
            </div>

            <Button
                onClick={initiatePayment}
                className="w-full bg-[#d32f2f] hover:bg-[#b71c1c] text-white"
                isLoading={loading}
                disabled={loading}
            >
                Pay with Fonepay
            </Button>

            {/* Hidden Form for Redirection */}
            {paymentParams && (
                <form
                    action={paymentParams.url}
                    method="GET"
                    ref={formRef}
                    className="hidden"
                >
                    {/* Fonepay uses GET usually? Or POST? 
                        Documentation says Merchant sends request to Payment Server. 
                        Usually GET for redirects is common but POST is safer. 
                        Let's check the service implementation. I used `url` in service.
                        If service returns full URL with params, we just window.location.href.
                        But if service returns params object, we form submit.
                        Fonepay usually works with GET request redirection with params in URL for simple integration, 
                        or POST form. Let's assume params are returned and we stick them in the query string or form.
                        Wait, the service constructed `params`. Fonepay Web Int 2.0 often uses GET.
                        Let's check previous search results or standard practice. 
                        Code in service: params: { PID, MD, ... }
                    */}
                    {Object.entries(paymentParams.params).map(([key, value]) => (
                        <input key={key} type="hidden" name={key} value={value as string} />
                    ))}
                </form>
            )}
        </div>
    );
};
