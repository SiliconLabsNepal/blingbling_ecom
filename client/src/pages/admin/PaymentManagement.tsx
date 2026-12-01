import { useState, useEffect } from "react";
import { DataTable, Column } from "../../components/ui/DataTable";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { adminService } from "../../services/api/adminService";
import { ErrorAlert } from "../../components/ui/ErrorAlert";

interface PaymentRecord {
    orderId: string;
    date: string;
    amount: number;
    method: string;
    transactionId?: string;
    status: string;
}

export function PaymentManagement() {
    // Removed useOrders from context, using local state and adminService
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [methodFilter, setMethodFilter] = useState<string>("all");

    // Fetch all orders for admin
    useEffect(() => {
        const fetchOrders = async () => {
            setLoading(true);
            try {
                // Fetch reasonably large number of orders for payments view, or implement pagination later
                // For now, grabbing first 100 to show functionality
                const response = await adminService.getAllOrders({ limit: 100, page: 1 });
                setOrders(response.orders || []);
            } catch (err: any) {
                setError(err.message || "Failed to load orders");
            } finally {
                setLoading(false);
            }
        };
        fetchOrders();
    }, []);

    const refreshOrders = async () => {
        const response = await adminService.getAllOrders({ limit: 100, page: 1 });
        setOrders(response.orders || []);
    };

    // Use empty array as fallback
    const allOrders = orders || [];

    // Transform orders into payment records
    const payments: PaymentRecord[] = allOrders.map((order) => ({
        orderId: order.id,
        date: order.createdAt,
        amount: order.total,
        method: order.paymentMethod,
        transactionId: (order as any).paymentDetails?.transactionId,
        status: order.status,
        paymentStatus: order.paymentStatus // Add paymentStatus to record
    }));

    const filteredPayments = payments.filter((payment) => {
        const matchesSearch =
            payment.orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (payment.transactionId?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
        const matchesMethod = methodFilter === "all" || payment.method === methodFilter;
        return matchesSearch && matchesMethod;
    });

    // Calculate statistics based on PAID status if possible, or just total items
    // If backend isn't sending paymentStatus, we might rely on status='DELIVERED' or 'PAID'
    // But currently we just sum everything in the list.
    const stats = {
        total: payments.reduce((sum, p) => sum + p.amount, 0),
        byMethod: {
            esewa: payments.filter((p) => p.method === "esewa" || p.method === "ESEWA").reduce((sum, p) => sum + p.amount, 0),
            khalti: payments.filter((p) => p.method === "khalti" || p.method === "KHALTI").reduce((sum, p) => sum + p.amount, 0),
            cod: payments.filter((p) => p.method === "cod" || p.method === "COD").reduce((sum, p) => sum + p.amount, 0),
        },
    };

    const columns: Column<PaymentRecord>[] = [
        {
            key: "orderId",
            header: "Order ID",
            sortable: true,
        },
        {
            key: "date",
            header: "Date",
            sortable: true,
            render: (payment) => new Date(payment.date).toLocaleDateString(),
        },
        {
            key: "amount",
            header: "Amount",
            sortable: true,
            render: (payment) => `Rs. ${payment.amount.toFixed(2)}`,
        },
        {
            key: "method",
            header: "Payment Method",
            sortable: true,
            render: (payment) => (
                <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 uppercase">
                    {payment.method}
                </span>
            ),
        },
        {
            key: "transactionId",
            header: "Transaction ID",
            render: (payment) => (
                <span className="font-mono text-xs">{payment.transactionId || "N/A"}</span>
            ),
        },
        {
            key: "status",
            header: "Order Status",
            sortable: true,
            render: (payment) => (
                <span
                    className={`px-2 py-1 text-xs rounded-full ${payment.status === "DELIVERED"
                        ? "bg-green-100 text-green-800"
                        : payment.status === "PENDING"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                >
                    {payment.status}
                </span>
            ),
        },
        {
            key: "status", // displaying paymentStatus reusing key or new key if interface allows
            header: "Payment Status",
            render: (payment) => (
                <span className={`px-2 py-1 text-xs rounded-full ${(payment as any).paymentStatus === 'PAID' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                    {(payment as any).paymentStatus || 'PENDING'}
                </span>
            )
        }
    ];

    return (
        <div className="space-y-6">
            {error && <ErrorAlert error={error} onRetry={refreshOrders} />}

            <h1 className="text-3xl font-bold text-gray-900">Payment Management</h1>

            {loading && (
                <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
            )}

            {/* Payment Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <p className="text-sm text-gray-600">Total Revenue</p>
                    <p className="text-2xl font-bold text-gray-900 mt-2">Rs. {stats.total.toFixed(2)}</p>
                </div>
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <p className="text-sm text-gray-600">eSewa</p>
                    <p className="text-2xl font-bold text-green-600 mt-2">Rs. {stats.byMethod.esewa.toFixed(2)}</p>
                </div>
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <p className="text-sm text-gray-600">Khalti</p>
                    <p className="text-2xl font-bold text-purple-600 mt-2">Rs. {stats.byMethod.khalti.toFixed(2)}</p>
                </div>
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <p className="text-sm text-gray-600">Cash on Delivery</p>
                    <p className="text-2xl font-bold text-orange-600 mt-2">Rs. {stats.byMethod.cod.toFixed(2)}</p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                        placeholder="Search by order ID or transaction ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <Select
                        value={methodFilter}
                        onChange={(e) => setMethodFilter(e.target.value)}
                        options={[
                            { value: "all", label: "All Payment Methods" },
                            { value: "esewa", label: "eSewa" },
                            { value: "khalti", label: "Khalti" },
                            { value: "cod", label: "Cash on Delivery" },
                        ]}
                    />
                </div>
            </div>

            {/* Payment Table */}
            <DataTable
                data={filteredPayments}
                columns={columns}
                keyExtractor={(payment) => payment.orderId}
            />
        </div>
    );
}
