import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Eye, Trash2 } from "lucide-react";
import { DataTable, Column } from "../../components/ui/DataTable";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Modal } from "../../components/ui/Modal";
import { useOrders, Order } from "../../context/OrdersContext";
import { ErrorAlert } from "../../components/ui/ErrorAlert";
import { Pagination } from "../../components/ui/Pagination";
import { adminService } from "../../services/api/adminService";

export function OrderManagement() {
    const { cancelOrder, error, refreshOrders } = useOrders();
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; orderId?: string }>({
        isOpen: false,
    });

    // Server-side pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(20);
    const [orders, setOrders] = useState<Order[]>([]);
    const [totalOrders, setTotalOrders] = useState(0);
    const [loading, setLoading] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);

    // Fetch orders from server
    useEffect(() => {
        const fetchOrders = async () => {
            setLoading(true);
            setFetchError(null);
            try {
                const response = await adminService.getAllOrders({
                    page: currentPage,
                    limit: itemsPerPage,
                    status: statusFilter === "all" ? undefined : statusFilter,
                });
                setOrders(response.orders || []);
                setTotalOrders(response.pagination?.total || 0);
            } catch (err: any) {
                setFetchError(err.message || "Failed to load orders");
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, [currentPage, itemsPerPage, statusFilter]);

    // Filter orders client-side by search term (optional, since most filtering is server-side)
    const filteredOrders = orders.filter((order) => {
        const matchesSearch = order.id.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesSearch;
    });

    const handleDelete = async () => {
        if (deleteModal.orderId) {
            await cancelOrder(deleteModal.orderId);
            setDeleteModal({ isOpen: false });
        }
    };

    const handleStatusChange = (orderId: string, newStatus: Order["status"]) => {
        // Update order status on server
        adminService.updateOrderStatus(orderId, newStatus)
            .then(() => {
                // Refresh orders after status update
                const fetchOrders = async () => {
                    try {
                        const response = await adminService.getAllOrders({
                            page: currentPage,
                            limit: itemsPerPage,
                            status: statusFilter === "all" ? undefined : statusFilter,
                        });
                        setOrders(response.orders || []);
                        setTotalOrders(response.pagination?.total || 0);
                    } catch (err) {
                        console.error("Failed to refresh orders", err);
                    }
                };
                fetchOrders();
            })
            .catch((err) => {
                console.error(`Failed to update order ${orderId} status:`, err);
            });
    };

    // Calculate pagination
    const totalPages = Math.ceil(totalOrders / itemsPerPage);

    // Handle page change
    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    // Handle items per page change
    const handleItemsPerPageChange = (newItemsPerPage: number) => {
        setItemsPerPage(newItemsPerPage);
        setCurrentPage(1);
    };

    const columns: Column<Order>[] = [
        {
            key: "id",
            header: "Order ID",
            sortable: true,
        },
        {
            key: "createdAt",
            header: "Date",
            sortable: true,
            render: (order) => new Date(order.createdAt).toLocaleDateString(),
        },
        {
            key: "total",
            header: "Total",
            sortable: true,
            render: (order) => `Rs. ${order.total.toFixed(2)}`,
        },
        {
            key: "paymentMethod",
            header: "Payment",
            render: (order) => order.paymentMethod.toUpperCase(),
        },
        {
            key: "status",
            header: "Status",
            sortable: true,
            render: (order) => (
                <select
                    value={order.status}
                    onChange={(e) => handleStatusChange(order.id, e.target.value as Order["status"])}
                    className="px-2 py-1 text-xs rounded border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                    <option value="PENDING">Pending</option>
                    <option value="PROCESSING">Processing</option>
                    <option value="SHIPPED">Shipped</option>
                    <option value="SHIPPED">Shipped</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="RETURN_REQUESTED">Return Requested</option>
                    <option value="RETURNED">Returned</option>
                </select>
            ),
        },
    ];

    const displayError = error || fetchError;

    return (
        <div className="space-y-6">
            {displayError && <ErrorAlert error={displayError} onRetry={refreshOrders} />}

            {loading && (
                <div className="text-center py-8">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
                    <p className="mt-2 text-gray-600">Loading orders...</p>
                </div>
            )}

            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-gray-900">Order Management</h1>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                        placeholder="Search by order ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <Select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        options={[
                            { value: "all", label: "All Status" },
                            { value: "pending", label: "Pending" },
                            { value: "processing", label: "Processing" },
                            { value: "shipped", label: "Shipped" },
                            { value: "delivered", label: "Delivered" },
                            { value: "RETURN_REQUESTED", label: "Return Requested" },
                            { value: "returned", label: "Returned" },
                        ]}
                    />
                </div>
            </div>

            {/* Order  */}
            <DataTable
                data={filteredOrders}
                columns={columns}
                keyExtractor={(order) => order.id}
                actions={(order) => (
                    <>
                        <Link to={`/admin/orders/${order.id}`}>
                            <Button variant="ghost" size="sm">
                                <Eye className="h-4 w-4" />
                            </Button>
                        </Link>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => setDeleteModal({ isOpen: true, orderId: order.id })}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </>
                )}
            />

            {/* Pagination */}
            {totalOrders > 0 && (
                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={totalOrders}
                    itemsPerPage={itemsPerPage}
                    onPageChange={handlePageChange}
                    onItemsPerPageChange={handleItemsPerPageChange}
                    showPageInfo={true}
                    showPageSizeSelector={true}
                    pageSizeOptions={[10, 20, 50, 100]}
                />
            )}

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false })}
                title="Delete Order"
                size="sm"
            >
                <div className="space-y-4">
                    <p className="text-gray-700">
                        Are you sure you want to delete this order? This action cannot be undone.
                    </p>
                    <div className="flex justify-end space-x-3">
                        <Button variant="outline" onClick={() => setDeleteModal({ isOpen: false })}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDelete}>
                            Delete
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
