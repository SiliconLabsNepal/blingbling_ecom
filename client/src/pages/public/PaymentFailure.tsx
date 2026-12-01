import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { AlertCircle } from 'lucide-react';

export function PaymentFailure() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
            <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center">
                <div className="h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="h-10 w-10 text-red-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Cancelled</h2>
                <p className="text-gray-600 mb-6">Your payment process was cancelled or failed. You have not been charged.</p>
                <div className="flex gap-4 justify-center">
                    <Button variant="outline" onClick={() => navigate('/')}>
                        Go Home
                    </Button>
                    <Button onClick={() => navigate('/cart')}>
                        Return to Cart
                    </Button>
                </div>
            </div>
        </div>
    );
}
