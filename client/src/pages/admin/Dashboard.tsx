import { Link } from "react-router-dom";
import { ShoppingCart, Package, DollarSign } from "lucide-react";
import { StatsCard } from "../../components/ui/StatsCard";
import { useProducts } from "../../context/ProductsContext";
import { useEffect, useState } from "react";
import { adminService } from "../../services/api/adminService";
import { Order as BaseOrder } from "../../context/OrdersContext";

interface AdminOrder extends BaseOrder {
    user?: {
        name: string;
        email: string;
    };
}

export function Dashboard() {
    const { products } = useProducts();
    const [stats, setStats] = useState({
        totalOrders: 0,
        totalRevenue: 0,
        pendingOrders: 0,
        deliveredOrders: 0,
    });
    const [recentOrders, setRecentOrders] = useState<AdminOrder[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                // Fetch Stats
                const statsData = await adminService.getOrderStats();
                setStats(statsData);

                // Fetch Recent Orders (Limit 5)
                const ordersData = await adminService.getAllOrders({ limit: 5, page: 1 });
                setRecentOrders(ordersData.orders || []);
            } catch (error) {
                console.error("Failed to load dashboard data", error);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    const handleStatusChange = async (orderId: string, newStatus: AdminOrder["status"]) => {
        // Optimistic update
        const oldOrders = [...recentOrders];
        setRecentOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));

        try {
            await adminService.updateOrderStatus(orderId, newStatus);
            // Optionally refresh stats here if status change affects them (e.g. pending/delivered counts)
            const statsData = await adminService.getOrderStats();
            setStats(statsData);
        } catch (error) {
            console.error("Failed to update status", error);
            // Revert
            setRecentOrders(oldOrders);
            alert("Failed to update status");
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatsCard
                    title="Total Orders"
                    value={stats.totalOrders || 0}
                    icon={ShoppingCart}
                    variant="green"
                />
                <StatsCard
                    title="Total Products"
                    value={products.length}
                    icon={Package}
                    variant="purple"
                />
                <StatsCard
                    title="Total Revenue"
                    value={`Rs. ${(stats.totalRevenue || 0).toFixed(2)}`}
                    icon={DollarSign}
                    variant="orange"
                />
            </div>

            {/* Secondary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Status</h3>
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <span className="text-gray-600">Pending</span>
                            <span className="font-semibold text-yellow-600">{stats.pendingOrders || 0}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-600">Delivered</span>
                            <span className="font-semibold text-green-600">{stats.deliveredOrders || 0}</span>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                    <div className="space-y-2">
                        <Link
                            to="/admin/users"
                            className="block px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                        >
                            Manage Users
                        </Link>
                        <Link
                            to="/admin/orders"
                            className="block px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                        >
                            View Orders
                        </Link>
                        <Link
                            to="/admin/products/new"
                            className="block px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                        >
                            Add New Product
                        </Link>
                    </div>
                </div>
            </div>

            {/* Recent Orders */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Recent Orders</h3>
                    <Link to="/admin/orders" className="text-sm text-blue-600 hover:text-blue-700">
                        View All
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left">Order ID</th>
                                <th className="px-4 py-3 text-left">Customer</th>
                                <th className="px-4 py-3 text-left">Date</th>
                                <th className="px-4 py-3 text-left">Total</th>
                                <th className="px-4 py-3 text-left">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recentOrders.map((order) => (
                                <tr key={order.id} className="border-b border-gray-100">
                                    <td className="px-4 py-3 font-medium">{order.id.slice(0, 8)}...</td>
                                    <td className="px-4 py-3">{order.user?.name || (typeof order.userId === 'string' ? order.userId.slice(0, 8) : 'Guest')}</td>
                                    <td className="px-4 py-3">{new Date(order.createdAt).toLocaleDateString()}</td>
                                    <td className="px-4 py-3">Rs. {order.total.toFixed(2)}</td>
                                    <td className="px-4 py-3">
                                        <select
                                            value={order.status}
                                            onChange={(e) => handleStatusChange(order.id, e.target.value as AdminOrder["status"])}
                                            className={`px-2 py-1 text-xs rounded border focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer
                                                ${order.status === "DELIVERED" ? "bg-green-50 border-green-200 text-green-800" :
                                                    order.status === "PENDING" ? "bg-yellow-50 border-yellow-200 text-yellow-800" :
                                                        "bg-white border-gray-300 text-gray-700"}`}
                                        >
                                            <option value="PENDING">Pending</option>
                                            <option value="PROCESSING">Processing</option>
                                            <option value="SHIPPED">Shipped</option>
                                            <option value="DELIVERED">Delivered</option>
                                            <option value="CANCELLED">Cancelled</option>
                                            <option value="RETURNED">Returned</option>
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {recentOrders.length === 0 && (
                        <div className="text-center py-8 text-gray-500">No orders yet</div>
                    )}
                </div>
            </div>
        </div>
    );
}
