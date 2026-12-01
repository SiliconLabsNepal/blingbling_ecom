import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { adminService } from "../../services/api/adminService";
import { useEffect, useState } from "react";

export function OrderDetailAdmin() {
    const { orderId } = useParams();
    const navigate = useNavigate();

    // State to hold the full order details including user
    const [order, setOrder] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!orderId) return;

        const loadOrder = async () => {
            setLoading(true);
            setError(null);
            try {
                // Fetch specific order directly
                const found = await adminService.getOrderById(orderId);
                setOrder(found || null);
            } catch (err: any) {
                console.error(err);
                setError(err.message || 'Failed to load order');
            } finally {
                setLoading(false);
            }
        }
        loadOrder();
    }, [orderId]);


    if (loading) {
        return <div className="p-8 text-center">Loading...</div>;
    }

    if (error) {
         return (
            <div className="text-center py-12">
                <p className="text-red-600 mb-4">Error: {error}</p>
                <Button onClick={() => navigate("/admin/orders")}>
                    Back to Orders
                </Button>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="text-center py-12">
                <p className="text-gray-600">Order not found</p>
                <Button onClick={() => navigate("/admin/orders")} className="mt-4">
                    Back to Orders
                </Button>
            </div>
        );
    }

    // Fallback for customer info
    // Fallback for customer info
    const customerName = order.user?.name || order.user?.fullName || order.shippingAddress?.fullName || "Guest";
    const customerEmail = order.user?.email || order.shippingAddress?.email || "N/A";

    return (
        <div className="space-y-6">
            <div className="flex items-center space-x-4">
                <Button variant="ghost" size="sm" onClick={() => navigate("/admin/orders")}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <h1 className="text-3xl font-bold text-gray-900">Order Details: {order.id.slice(0, 8)}...</h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Order Information */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Information</h2>
                    <div className="space-y-3">
                        <div>
                            <p className="text-sm text-gray-600">Order ID</p>
                            <p className="font-medium">{order.id}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Date</p>
                            <p className="font-medium">{new Date(order.createdAt).toLocaleString()}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Status</p>
                            <span
                                className={`inline-block px-2 py-1 text-xs rounded-full ${order.status === "DELIVERED"
                                    ? "bg-green-100 text-green-800"
                                    : order.status === "PENDING"
                                        ? "bg-yellow-100 text-yellow-800"
                                        : order.status === "RETURN_REQUESTED"
                                            ? "bg-red-100 text-red-800"
                                            : "bg-blue-100 text-blue-800"
                                    }`}
                            >
                                {order.status}
                            </span>
                        </div>

                        {/* Return Request Info & Actions */}
                        {order.returns?.[0] && order.status === 'RETURN_REQUESTED' && (
                            <div className="bg-red-50 p-4 rounded-md border border-red-200 mt-4">
                                <h3 className="font-semibold text-red-800 mb-2">Return Request</h3>
                                <p className="text-sm text-red-700"><strong>Reason:</strong> {order.returns[0].reason}</p>
                                <p className="text-sm text-red-700 mb-4"><strong>Date:</strong> {new Date(order.returns[0].createdAt).toLocaleDateString()}</p>

                                <div className="flex gap-2">
                                    <Button
                                        size="sm"
                                        className="bg-green-600 hover:bg-green-700 text-white"
                                        onClick={async () => {
                                            if (confirm('Approve return?')) {
                                                try {
                                                    // Assuming we imported orderService or can pass it
                                                    // We need to import orderService if not available
                                                    const { orderService } = await import("../../services/api/orderService");
                                                    await orderService.processReturn(order.returns[0].id, 'APPROVED', true);
                                                    alert('Return Approved');
                                                    // refresh
                                                    window.location.reload();
                                                } catch (e: any) {
                                                    console.error(e);
                                                    alert('Error: ' + e.message);
                                                }
                                            }
                                        }}
                                    >
                                        Approve (Restock)
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="destructive"
                                        onClick={async () => {
                                            if (confirm('Reject return?')) {
                                                try {
                                                    const { orderService } = await import("../../services/api/orderService");
                                                    await orderService.processReturn(order.returns[0].id, 'REJECTED', false);
                                                    alert('Return Rejected');
                                                    window.location.reload();
                                                } catch (e: any) {
                                                    console.error(e);
                                                    alert('Error: ' + e.message);
                                                }
                                            }
                                        }}
                                    >
                                        Reject
                                    </Button>
                                </div>
                            </div>
                        )}

                        <div>
                            <p className="text-sm text-gray-600">Payment Status</p>
                            <span
                                className={`inline-block px-2 py-1 text-xs rounded-full ${order.paymentStatus === "PAID"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-yellow-100 text-yellow-800"
                                    }`}
                            >
                                {order.paymentStatus || 'PENDING'}
                            </span>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Total</p>
                            <p className="font-medium text-lg">Rs. {order.total.toFixed(2)}</p>
                        </div>
                    </div>
                </div>

                {/* Customer Information */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Customer Information</h2>
                    <div className="space-y-3">
                        <div>
                            <p className="text-sm text-gray-600">Name</p>
                            <p className="font-medium">{customerName}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Email</p>
                            <p className="font-medium">{customerEmail}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Phone</p>
                            <p className="font-medium">{order.shippingAddress?.phone || order.user?.phone || 'N/A'}</p>
                        </div>
                    </div>
                </div>

                {/* Shipping Address */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Shipping Address</h2>
                    <div className="space-y-2">
                        <p className="font-medium">{order.shippingAddress?.fullName || 'N/A'}</p>
                        <p className="text-gray-600">{order.shippingAddress?.address || 'N/A'}</p>
                        <p className="text-gray-600">
                            {order.shippingAddress?.city}, {order.shippingAddress?.postalCode}
                        </p>
                    </div>
                </div>

                {/* Payment Information */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment Information</h2>
                    <div className="space-y-3">
                        <div>
                            <p className="text-sm text-gray-600">Payment Method</p>
                            <p className="font-medium uppercase">{order.paymentMethod}</p>
                        </div>
                        {order.paymentDetails?.transactionId && (
                            <div>
                                <p className="text-sm text-gray-600">Transaction ID</p>
                                <p className="font-mono text-sm font-medium">{order.paymentDetails.transactionId}</p>
                            </div>
                        )}
                        <div>
                            <p className="text-sm text-gray-600">Amount Paid</p>
                            <p className="font-medium">Rs. {order.paymentDetails?.paidAmount.toFixed(2) || order.total.toFixed(2)}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Order Items */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Items</h2>
                <div className="space-y-4">
                    {order.items?.map((item: any) => (
                        <div key={item.id || item.productId} className="flex items-center space-x-4 pb-4 border-b border-gray-100 last:border-0">
                            {/* item.product exists if we included it, or we use item properties directly */}
                            {/* Safe navigation for product image/name */}
                            {(item.product?.images?.[0]?.url || item.image) && (
                                <img
                                    src={item.product?.images?.[0]?.url || item.image}
                                    alt={item.product?.name || item.productName}
                                    className="h-16 w-16 rounded object-cover"
                                />
                            )}
                            <div className="flex-1">
                                <p className="font-medium">{item.product?.name || item.productName || 'Unknown Product'}</p>
                                <p className="text-sm text-gray-600">
                                    Quantity: {item.quantity} × Rs. {item.price.toFixed(2)}
                                </p>
                            </div>
                            <p className="font-semibold">Rs. {(item.quantity * item.price).toFixed(2)}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
