import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useOrders } from "../../context/OrdersContext";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { ArrowLeft, Loader2 } from "lucide-react";
import { PaymentMethodSelector, PaymentMethod } from "../../components/payment/PaymentMethodSelector";
import { EsewaPayment } from "../../components/payment/EsewaPayment";
import { KhaltiPayment } from "../../components/payment/KhaltiPayment";
import { FonepayPayment } from "../../components/payment/FonepayPayment";
import { CashOnDelivery } from "../../components/payment/CashOnDelivery";
import { LocationPicker } from "../../components/ui/LocationPicker";

export function Checkout() {
    const navigate = useNavigate();
    const { items, total, clearCart } = useCart();
    const { createOrder } = useOrders();
    const { user } = useAuth();
    const [step, setStep] = useState<"shipping" | "payment">("shipping");
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("esewa");
    const [isProcessing, setIsProcessing] = useState(false);
    const [createdOrder, setCreatedOrder] = useState<{ id: string } | null>(null);

    const [shippingData, setShippingData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        address: "",
        city: "",
        postalCode: "",
        phone: "",
        latitude: undefined as number | undefined,
        longitude: undefined as number | undefined,
    });

    // Auto-fill user data
    useEffect(() => {
        if (user) {
            const defaultAddress = user.addresses?.find(a => a.isDefault) || user.addresses?.[0];

            setShippingData(prev => ({
                ...prev,
                firstName: user.firstName || prev.firstName,
                lastName: user.lastName || prev.lastName,
                email: user.email || prev.email,
                address: defaultAddress?.street || prev.address,
                city: defaultAddress?.city || prev.city,
                postalCode: defaultAddress?.zipCode || prev.postalCode,
            }));
        }
    }, [user]);

    if (items.length === 0 && !createdOrder) {
        return (
            <div className="text-center py-12">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Your cart is empty</h2>
                <Button onClick={() => navigate("/shop")}>Start Shopping</Button>
            </div>
        );
    }

    const handleShippingSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setStep("payment");
    };

    const handleCreateOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsProcessing(true);
        try {
            // Create order
            const orderItems = items.map((item) => ({
                productId: item.id,
                quantity: item.quantity,
            }));

            const orderId = await createOrder({
                items: orderItems,
                shippingAddress: {
                    fullName: `${shippingData.firstName} ${shippingData.lastName}`,
                    email: shippingData.email,
                    address: shippingData.address,
                    city: shippingData.city,
                    postalCode: shippingData.postalCode,
                    phone: shippingData.phone,
                    latitude: shippingData.latitude,
                    longitude: shippingData.longitude
                },
                paymentMethod,
            });

            if (orderId) {
                if (paymentMethod === 'cod') {
                    clearCart();
                    navigate(`/order-confirmation/${orderId}`);
                } else {
                    // For online payments, we allow the user to proceed to payment
                    setCreatedOrder({ id: orderId });
                }
            }
        } catch (error) {
            console.error("Order creation failed:", error);
        } finally {
            setIsProcessing(false);
        }
    };

    // If order is created, show the specific payment component
    if (createdOrder) {
        return (
            <div className="max-w-2xl mx-auto py-12 px-4">
                <div className="bg-white p-8 rounded-lg shadow-md text-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Complete Your Payment</h2>
                    <p className="text-gray-600 mb-8">Order #{createdOrder.id} has been created. Please complete the payment using the method below.</p>

                    {paymentMethod === 'esewa' && (
                        <EsewaPayment orderId={createdOrder.id} onError={(msg) => console.error(msg)} />
                    )}
                    {paymentMethod === 'khalti' && (
                        <KhaltiPayment orderId={createdOrder.id} onError={(msg) => console.error(msg)} />
                    )}
                    {paymentMethod === 'fonepay' && (
                        <FonepayPayment orderId={createdOrder.id} onError={(msg) => console.error(msg)} />
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto relative">
            {/* Loading Overlay */}
            {isProcessing && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center rounded-lg">
                    <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
                    <p className="text-lg font-medium text-gray-900">Processing your order...</p>
                </div>
            )}

            <Button
                variant="ghost"
                className="mb-8 pl-0 hover:bg-transparent hover:text-primary"
                onClick={() => step === "payment" ? setStep("shipping") : navigate("/cart")}
                disabled={isProcessing}
            >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-6">
                        {step === "shipping" ? "Shipping Information" : "Payment Details"}
                    </h1>

                    {!user && step === "shipping" && (
                        <div className="mb-6 p-4 bg-blue-50 text-blue-700 rounded-md text-sm flex justify-between items-center">
                            <span>Already have an account?</span>
                            <Link to="/login?redirect=/checkout" className="font-medium hover:underline">
                                Log in
                            </Link>
                        </div>
                    )}

                    {step === "shipping" ? (
                        <form onSubmit={handleShippingSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Email</label>
                                <Input
                                    required
                                    type="email"
                                    placeholder="john@example.com"
                                    value={shippingData.email}
                                    onChange={(e) => setShippingData({ ...shippingData, email: e.target.value })}
                                    disabled={!!user}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">First Name</label>
                                    <Input
                                        required
                                        placeholder="John"
                                        value={shippingData.firstName}
                                        onChange={(e) => setShippingData({ ...shippingData, firstName: e.target.value })}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">Last Name</label>
                                    <Input
                                        required
                                        placeholder="Doe"
                                        value={shippingData.lastName}
                                        onChange={(e) => setShippingData({ ...shippingData, lastName: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Phone</label>
                                <Input
                                    required
                                    type="tel"
                                    placeholder="+977 98XXXXXXXX"
                                    value={shippingData.phone}
                                    onChange={(e) => setShippingData({ ...shippingData, phone: e.target.value })}
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Location</label>
                                {!shippingData.address ? (
                                    <>
                                        <LocationPicker
                                            onLocationSelect={(loc, addressDetails) => {
                                                setShippingData(prev => ({
                                                    ...prev,
                                                    latitude: loc.lat,
                                                    longitude: loc.lng,
                                                    // Auto-fill address details
                                                    address: addressDetails?.street || prev.address,
                                                    city: addressDetails?.city || prev.city,
                                                    postalCode: addressDetails?.zipCode || prev.postalCode
                                                }));
                                            }}
                                        />
                                        <p className="text-xs text-gray-500">Select your delivery location on the map.</p>
                                    </>
                                ) : (
                                    <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                        <div className="flex justify-between items-center">
                                            <p className="text-sm text-gray-600">
                                                Location selected via address.
                                                <button
                                                    type="button"
                                                    onClick={() => setShippingData(prev => ({ ...prev, address: "" }))}
                                                    className="ml-2 text-primary hover:underline"
                                                >
                                                    Change / Find on Map
                                                </button>
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Address Details</label>
                                <Input
                                    required
                                    placeholder="House No, Street, Landmark"
                                    value={shippingData.address}
                                    onChange={(e) => setShippingData({ ...shippingData, address: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">City</label>
                                    <Input
                                        required
                                        placeholder="Kathmandu"
                                        value={shippingData.city}
                                        onChange={(e) => setShippingData({ ...shippingData, city: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">ZIP Code</label>
                                    <Input
                                        required
                                        placeholder="44600"
                                        value={shippingData.postalCode}
                                        onChange={(e) => setShippingData({ ...shippingData, postalCode: e.target.value })}
                                    />
                                </div>
                            </div>
                            <Button type="submit" className="w-full mt-6" size="lg">
                                Continue to Payment
                            </Button>
                        </form>
                    ) : (
                        <form onSubmit={handleCreateOrder} className="space-y-6">
                            <PaymentMethodSelector
                                selectedMethod={paymentMethod}
                                onMethodChange={setPaymentMethod}
                            />

                            <div className="mt-8">
                                <Button
                                    type="submit"
                                    className="w-full bg-black text-white hover:bg-gray-800"
                                    isLoading={isProcessing}
                                >
                                    {paymentMethod === 'cod' ? 'Place Order' : 'Proceed to Payment'}
                                </Button>
                            </div>
                        </form>
                    )}
                </div>

                <div className="bg-gray-50 rounded-lg p-6 h-fit border border-gray-200">
                    <h2 className="text-lg font-medium text-gray-900 mb-4">Order Summary</h2>
                    <div className="space-y-4 mb-6">
                        {items.map((item) => {
                            const price = item.price;
                            let finalPrice = price;
                            if (item.discount && item.discount.isActive && new Date() >= new Date(item.discount.startDate) && new Date() <= new Date(item.discount.endDate)) {
                                if (item.discount.type === 'PERCENTAGE') {
                                    finalPrice = price - (price * item.discount.value / 100);
                                } else {
                                    finalPrice = price - item.discount.value;
                                }
                            }

                            return (
                                <div key={item.id} className="flex justify-between text-sm">
                                    <span className="text-gray-600">
                                        {item.quantity}x {item.name}
                                    </span>
                                    <span className="font-medium text-gray-900">
                                        Rs. {(finalPrice * item.quantity).toFixed(2)}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                    <div className="border-t border-gray-200 pt-4 space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Subtotal</span>
                            <span className="font-medium text-gray-900">Rs. {total.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Shipping</span>
                            <span className="font-medium text-gray-900">Free</span>
                        </div>
                        <div className="flex justify-between text-lg font-bold pt-2">
                            <span>Total</span>
                            <span className="text-primary">Rs. {total.toFixed(2)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
