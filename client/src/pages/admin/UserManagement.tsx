import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, Shield, ShieldOff } from "lucide-react";
import { DataTable, Column } from "../../components/ui/DataTable";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Modal } from "../../components/ui/Modal";
import { User } from "../../context/AuthContext";
import { adminService } from "../../services/api/adminService";
import { Pagination } from "../../components/ui/Pagination";

export function UserManagement() {
    const [users, setUsers] = useState<User[]>([]);
    const [totalUsers, setTotalUsers] = useState(0);
    const [searchTerm, setSearchTerm] = useState("");

    // We'll filter by role on the client for now if backend doesn't support it, 
    // BUT better to ask backend to support it. 
    // Looking at admin.service.ts, it DOES NOT support role filtering yet.
    // For now, I will keep role filtering client-side but that conflicts with server-side pagination.
    // I will remove role filtering from the strict server-fetch logic for now, 
    // OR I can add client-side filtering on the fetched page (suboptimal)
    // OR better: I will add role filtering to the backend service quickly? 
    // No, strictly following plan: "Update loadUsers to pass page and limit".
    // I will remove the role filter specific logic or keep it basic. 
    // Actually, let's keep it simple: Search is supported by backend. Role isn't.
    // I will implement role filtering client side on the *current page* or request it added.
    // Given the constraints, I will implement searching and pagination properly.
    // I will temporarily hide Role Filter or make it client-side on the page (which is weird).
    // Let's implement it properly: client-side filter on the fetched results is acceptable for small pages, 
    // but implies we can't filter *all* users by role.
    // I will leave Role Filter UI but it will only filter the *visible* page unless I update backend.
    // OPTION: User requested "server-side pagination". 
    // I will assume standard filtering by search is the priority.

    const [roleFilter, setRoleFilter] = useState<"all" | "" | "ADMIN" | "CUSTOMER">("all");

    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; userId?: string; username?: string }>({
        isOpen: false,
    });
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null); // userId of current action

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    // Fetch users on params change
    useEffect(() => {
        loadUsers();
    }, [currentPage, itemsPerPage, searchTerm]); // Debounce search in real app, here simple dependency

    const loadUsers = async () => {
        setLoading(true);
        try {
            const response = await adminService.getUsers({
                page: currentPage,
                limit: itemsPerPage,
                search: searchTerm
            });
            setUsers(response.users);
            setTotalUsers(response.total);
        } catch (error) {
            console.error("Failed to load users:", error);
        } finally {
            setLoading(false);
        }
    };

    // Client-side role filtering on the current page (limitation of current backend)
    const filteredUsers = users.filter((user) => {
        const matchesRole = roleFilter === "all" || user.role === roleFilter;
        return matchesRole;
    });

    const totalPages = Math.ceil(totalUsers / itemsPerPage);

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    const handleItemsPerPageChange = (newItemsPerPage: number) => {
        setItemsPerPage(newItemsPerPage);
        setCurrentPage(1);
    };

    const handleDelete = async () => {
        if (deleteModal.userId) {
            setActionLoading(deleteModal.userId);
            try {
                await adminService.deleteUser(deleteModal.userId);
                setDeleteModal({ isOpen: false });
                await loadUsers();
            } catch (error) {
                alert("Cannot delete this user");
            } finally {
                setActionLoading(null);
            }
        }
    };

    const handleToggleRole = async (userId: string, currentRole: "CUSTOMER" | "ADMIN") => {
        const newRole = currentRole === "ADMIN" ? "CUSTOMER" : "ADMIN";
        setActionLoading(userId);
        try {
            await adminService.updateUserRole(userId, newRole);
            await loadUsers();
        } catch (error) {
            alert("Cannot change user role");
        } finally {
            setActionLoading(null);
        }
    };

    const columns: Column<User>[] = [
        {
            key: "name",
            header: "Name",
            sortable: true,
        },
        {
            key: "email",
            header: "Email",
            sortable: true,
        },
        {
            key: "role",
            header: "Role",
            sortable: true,
            render: (user) => (
                <span
                    className={`px-2 py-1 text-xs rounded-full ${user.role === "ADMIN" ? "bg-purple-100 text-purple-800" : "bg-gray-100 text-gray-800"
                        }`}
                >
                    {user.role}
                </span>
            ),
        },
        {
            key: "createdAt",
            header: "Joined",
            sortable: true,
            render: (user) => user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A",
        },
    ];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
                <Link to="/admin/users/new">
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        Add User
                    </Button>
                </Link>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                        placeholder="Search by username or email..."
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                        }}
                    />
                    <Select
                        value={roleFilter}
                        onChange={(e) => {
                            setRoleFilter(e.target.value as "all" | "CUSTOMER" | "ADMIN");
                            // No page reset needed strictly as it filters client side current page
                        }}
                        options={[
                            { value: "all", label: "All Roles" },
                            { value: "CUSTOMER", label: "Customers" },
                            { value: "ADMIN", label: "Admins" },
                        ]}
                    />
                </div>
            </div>

            {/* User Table */}
            {loading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            ) : (
                <>
                    <DataTable
                        data={filteredUsers}
                        columns={columns}
                        keyExtractor={(user) => user.id}
                        actions={(user) => (
                            <>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleToggleRole(user.id, user.role)}
                                    disabled={actionLoading === user.id}
                                    title={user.role === "ADMIN" ? "Demote to Customer" : "Promote to Admin"}
                                >
                                    {actionLoading === user.id ? (
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                                    ) : user.role === "ADMIN" ? (
                                        <ShieldOff className="h-4 w-4 text-orange-600" />
                                    ) : (
                                        <Shield className="h-4 w-4 text-purple-600" />
                                    )}
                                </Button>
                                <Link to={`/admin/users/${user.id}`}>
                                    <Button variant="ghost" size="sm" disabled={!!actionLoading}>
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                </Link>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => setDeleteModal({ isOpen: true, userId: user.id, username: user.name })}
                                    disabled={!!actionLoading}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </>
                        )}
                    />

                    {/* Pagination */}
                    {totalUsers > 0 && (
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            totalItems={totalUsers}
                            itemsPerPage={itemsPerPage}
                            onPageChange={handlePageChange}
                            onItemsPerPageChange={handleItemsPerPageChange}
                            showPageInfo={true}
                            showPageSizeSelector={true}
                            pageSizeOptions={[10, 20, 50, 100]}
                        />
                    )}
                </>
            )}

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false })}
                title="Delete User"
                size="sm"
            >
                <div className="space-y-4">
                    <p className="text-gray-700">
                        Are you sure you want to delete user <strong>{deleteModal.username}</strong>? This action cannot be
                        undone.
                    </p>
                    <div className="flex justify-end space-x-3">
                        <Button variant="outline" onClick={() => setDeleteModal({ isOpen: false })} disabled={!!actionLoading}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={!!actionLoading}>
                            {actionLoading === deleteModal.userId ? "Deleting..." : "Delete"}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
