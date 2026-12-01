import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import api from '../../services/api/apiClient';

export function PaymentSuccess() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState<'verifying' | 'success' | 'failed'>('verifying');
    const [message, setMessage] = useState('Verifying your payment...');

    useEffect(() => {
        const verifyPayment = async () => {
            // Extract all possible params from various gateways
            const params: any = {};
            for (const [key, value] of searchParams.entries()) {
                params[key] = value;
            }

            // Determine gateway and orderId if possible, or just send all params to backend
            // Our backend verify endpoint expects: { paymentMethod, orderId, gatewayResponse }
            // But usually gateways return orderId in some param (oid, PRN, pidx etc).
            // Since we might not know the exact orderId easily if it's not standardized without 
            // decoding 3 different schemas, we can send the raw params to a generic verify endpoint 
            // OR we try to detect.

            // However, our backend /payment/verify requires { orderId, paymentMethod, gatewayResponse }
            // Let's assume we can deduce paymentMethod from params or we stored it in local storage?
            // Storing in local storage is unreliable. 
            // Better: Backend should be able to identifying transaction from params 
            // (e.g. 'oid' for eSewa, 'pidx' for Khalti, 'PRN' for Fonepay).

            // Let's deduce orderId and method from params for now to fit our backend API.
            // Let's deduce orderId and method from params for now to fit our backend API.
            let orderId = params.oid || params.purchase_order_id || params.PRN;
            let paymentMethod = 'UNKNOWN';

            // Check for eSewa V2 'data' parameter
            if (params.data) {
                try {
                    const decodedEsewa = JSON.parse(atob(params.data));
                    if (decodedEsewa.transaction_uuid) {
                        orderId = decodedEsewa.transaction_uuid;
                        paymentMethod = 'ESEWA';
                    }
                } catch (e) {
                    console.error("Failed to decode eSewa data", e);
                }
            }

            if (params.oid && params.amt && params.refId) paymentMethod = 'ESEWA';
            else if (params.pidx) paymentMethod = 'KHALTI';
            else if (params.PRN && params.UID) paymentMethod = 'FONEPAY';

            if (!orderId) {
                // Special handling for Khalti if pidx is present, we might need to lookup pidx -> orderId 
                // but usually Khalti returns purchase_order_id if we sent it.
                // If not found, we can't verify easily.
                console.error("Could not detect Order ID from callback params", params);
                setStatus('failed');
                setMessage('Invalid payment response. Missing Order ID.');
                return;
            }

            try {
                // Call backend verify
                await api.post('/payment/verify', {
                    orderId,
                    paymentMethod,
                    gatewayResponse: params
                });

                setStatus('success');
                setMessage('Payment confirmed! Your order has been placed successfully.');

            } catch (error: any) {
                console.error("Verification failed", error);
                setStatus('failed');
                setMessage(error.response?.data?.message || 'Payment verification failed. Please contact support.');
            }
        };

        verifyPayment();
    }, [searchParams]);

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
            <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center">

                {status === 'verifying' && (
                    <>
                        <Loader2 className="h-16 w-16 text-primary animate-spin mx-auto mb-4" />
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Verifying Payment</h2>
                        <p className="text-gray-600">{message}</p>
                    </>
                )}

                {status === 'success' && (
                    <>
                        <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCircle className="h-10 w-10 text-green-600" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Success!</h2>
                        <p className="text-gray-600 mb-6">{message}</p>
                        <Button onClick={() => navigate('/shop')}>
                            Continue Shopping
                        </Button>
                    </>
                )}

                {status === 'failed' && (
                    <>
                        <div className="h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <AlertCircle className="h-10 w-10 text-red-600" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Failed</h2>
                        <p className="text-gray-600 mb-6">{message}</p>
                        <div className="flex gap-4 justify-center">
                            <Button variant="outline" onClick={() => navigate('/')}>
                                Go Home
                            </Button>
                            <Button onClick={() => navigate('/cart')}>
                                Try Again
                            </Button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
