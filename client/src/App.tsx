import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useAuth } from "./context/AuthContext";
import { ScrollToTop } from "./components/ScrollToTop";

// Lazy load all route components for code splitting
// Public pages
const Layout = lazy(() => import("./components/layout/Layout").then(m => ({ default: m.Layout })));
const Home = lazy(() => import("./pages/public/Home").then(m => ({ default: m.Home })));
const Shop = lazy(() => import("./pages/public/Shop").then(m => ({ default: m.Shop })));
const ProductDetails = lazy(() => import("./pages/public/ProductDetails").then(m => ({ default: m.ProductDetails })));
const Cart = lazy(() => import("./pages/public/Cart").then(m => ({ default: m.Cart })));
const Login = lazy(() => import("./pages/public/Login").then(m => ({ default: m.Login })));
const Signup = lazy(() => import("./pages/public/Signup").then(m => ({ default: m.Signup })));
const PasswordReset = lazy(() => import("./pages/public/PasswordReset").then(m => ({ default: m.PasswordReset })));
const Checkout = lazy(() => import("./pages/public/Checkout").then(m => ({ default: m.Checkout })));
const OrderConfirmation = lazy(() => import("./pages/public/OrderConfirmation").then(m => ({ default: m.OrderConfirmation })));
const PaymentSuccess = lazy(() => import("./pages/public/PaymentSuccess").then(m => ({ default: m.PaymentSuccess })));
const PaymentFailure = lazy(() => import("./pages/public/PaymentFailure").then(m => ({ default: m.PaymentFailure })));
const About = lazy(() => import("./pages/public/About").then(m => ({ default: m.About })));
const Contact = lazy(() => import("./pages/public/Contact").then(m => ({ default: m.Contact })));
const NotFound = lazy(() => import("./pages/public/NotFound").then(m => ({ default: m.NotFound })));

// Admin pages
const Dashboard = lazy(() => import("./pages/admin/Dashboard").then(m => ({ default: m.Dashboard })));
const ProductEditor = lazy(() => import("./pages/admin/ProductEditor").then(m => ({ default: m.ProductEditor })));
const ProductManagement = lazy(() => import("./pages/admin/ProductManagement").then(m => ({ default: m.ProductManagement })));
const UserManagement = lazy(() => import("./pages/admin/UserManagement").then(m => ({ default: m.UserManagement })));
const UserEditor = lazy(() => import("./pages/admin/UserEditor").then(m => ({ default: m.UserEditor })));
const OrderManagement = lazy(() => import("./pages/admin/OrderManagement").then(m => ({ default: m.OrderManagement })));
const OrderDetailAdmin = lazy(() => import("./pages/admin/OrderDetailAdmin").then(m => ({ default: m.OrderDetailAdmin })));
const PaymentManagement = lazy(() => import("./pages/admin/PaymentManagement").then(m => ({ default: m.PaymentManagement })));
const DiscountManagement = lazy(() => import("./pages/admin/DiscountManagement").then(m => ({ default: m.DiscountManagement })));
const AdminLayout = lazy(() => import("./components/admin/AdminLayout").then(m => ({ default: m.AdminLayout })));

// User dashboard pages
const UserDashboard = lazy(() => import("./pages/user/UserDashboard").then(m => ({ default: m.UserDashboard })));
const OrderHistory = lazy(() => import("./pages/user/OrderHistory").then(m => ({ default: m.OrderHistory })));
const OrderDetails = lazy(() => import("./pages/user/OrderDetails").then(m => ({ default: m.OrderDetails })));
const UserProfile = lazy(() => import("./pages/user/UserProfile").then(m => ({ default: m.UserProfile })));
const Wishlist = lazy(() => import("./pages/user/Wishlist").then(m => ({ default: m.Wishlist })));

// Loading fallback component
function LoadingFallback() {
    return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
    );
}

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
    const { isAuthenticated, isAdmin, loading } = useAuth();
    const location = window.location;

    // Wait for auth to initialize before redirecting
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!isAuthenticated) {
        // Preserve the current path to redirect back after login
        const redirectPath = `${location.pathname}${location.search}`;
        return <Navigate to={`/login?redirect=${encodeURIComponent(redirectPath)}`} replace />;
    }

    if (adminOnly && !isAdmin) return <Navigate to="/" replace />;

    return <>{children}</>;
}

function App() {
    return (
        <>
            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 4000,
                    style: {
                        background: '#363636',
                        color: '#fff',
                    },
                    success: {
                        duration: 3000,
                        iconTheme: {
                            primary: '#10b981',
                            secondary: '#fff',
                        },
                    },
                    error: {
                        duration: 4000,
                        iconTheme: {
                            primary: '#ef4444',
                            secondary: '#fff',
                        },
                    },
                }}
            />
            <Suspense fallback={<LoadingFallback />}>
                <ScrollToTop />
                <Routes>
                    {/* <Route path="/auth-diagnostic" element={<AuthDiagnostic />} /> */}
                    <Route path="/" element={<Layout />}>
                        <Route index element={<Home />} />
                        <Route path="shop" element={<Shop />} />
                        <Route path="product/:id" element={<ProductDetails />} />
                        <Route path="cart" element={<Cart />} />
                        <Route path="login" element={<Login />} />
                        <Route path="signup" element={<Signup />} />
                        <Route path="password-reset" element={<PasswordReset />} />
                        <Route path="checkout" element={<Checkout />} />
                        <Route path="order-confirmation/:orderId" element={<OrderConfirmation />} />
                        <Route path="payment/success" element={<PaymentSuccess />} />
                        <Route path="payment/failure" element={<PaymentFailure />} />
                        <Route path="about" element={<About />} />
                        <Route path="contact" element={<Contact />} />

                        <Route path="*" element={<NotFound />} />

                        {/* User Dashboard Routes */}
                        <Route path="dashboard" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>}>
                            <Route index element={<Navigate to="/dashboard/orders" />} />
                            <Route path="orders" element={<OrderHistory />} />
                            <Route path="orders/:orderId" element={<OrderDetails />} />
                            <Route path="wishlist" element={<Wishlist />} />
                            <Route path="profile" element={<UserProfile />} />
                        </Route>
                    </Route>

                    {/* Admin Routes with AdminLayout */}
                    <Route
                        path="/admin"
                        element={
                            <ProtectedRoute adminOnly>
                                <AdminLayout />
                            </ProtectedRoute>
                        }
                    >
                        <Route index element={<Dashboard />} />
                        <Route path="users" element={<UserManagement />} />
                        <Route path="users/new" element={<UserEditor />} />
                        <Route path="users/:id" element={<UserEditor />} />
                        <Route path="orders" element={<OrderManagement />} />
                        <Route path="orders/:orderId" element={<OrderDetailAdmin />} />
                        <Route path="payments" element={<PaymentManagement />} />
                        <Route path="products" element={<ProductManagement />} />
                        <Route path="products/new" element={<ProductEditor />} />
                        <Route path="products/:id" element={<ProductEditor />} />
                        <Route path="discounts" element={<DiscountManagement />} />
                    </Route>
                </Routes>
            </Suspense>
        </>
    );
}

export default App;

