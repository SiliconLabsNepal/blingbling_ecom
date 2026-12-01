import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "../../components/ui/Card";
import { CheckCircle } from "lucide-react";

export function PasswordReset() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");

    const [email, setEmail] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState("");

    // Auth context
    const { resetPassword, confirmPasswordReset } = useAuth();

    const navigate = useNavigate();

    // Handle initial request (sending email)
    const handleRequestSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        const result = await resetPassword(email);

        if (result) {
            setSuccess(true);
        } else {
            setError("No account found with this email address.");
        }
        setLoading(false);
    };

    // Handle actual password reset (with token)
    const handleResetSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        if (newPassword.length < 6) {
            setError("Password must be at least 6 characters");
            return;
        }

        setLoading(true);

        const result = await confirmPasswordReset(token!, newPassword);

        if (result) {
            setSuccess(true);
            setTimeout(() => {
                navigate("/login");
            }, 3000);
        } else {
            setError("Failed to reset password. The link may be invalid or expired.");
        }
        setLoading(false);
    };

    // Render "Success" state (Email sent or Password Reset)
    if (success) {
        return (
            <div className="flex items-center justify-center min-h-[70vh]">
                <Card className="w-full max-w-md">
                    <CardContent className="pt-6 text-center space-y-4">
                        <div className="flex justify-center">
                            <CheckCircle className="h-16 w-16 text-green-500" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900">
                            {token ? "Password Reset Successfully" : "Check Your Email"}
                        </h2>
                        <p className="text-gray-600">
                            {token
                                ? "Your password has been updated. Redirecting to login..."
                                : <span>We've sent password reset instructions to <strong>{email}</strong></span>
                            }
                        </p>
                    </CardContent>
                    <CardFooter>
                        <Link to="/login" className="w-full">
                            <Button className="w-full">Back to Login</Button>
                        </Link>
                    </CardFooter>
                </Card>
            </div>
        );
    }

    // Render "New Password" Form (if token is present)
    if (token) {
        return (
            <div className="flex items-center justify-center min-h-[70vh]">
                <Card className="w-full max-w-md">
                    <CardHeader>
                        <CardTitle className="text-center">Set New Password</CardTitle>
                        <p className="text-center text-sm text-gray-500 mt-2">
                            Enter your new password below
                        </p>
                    </CardHeader>
                    <form onSubmit={handleResetSubmit}>
                        <CardContent className="space-y-4">
                            {error && (
                                <div className="p-3 text-sm text-red-600 bg-red-50 rounded-md border border-red-200">
                                    {error}
                                </div>
                            )}

                            <div className="space-y-2">
                                <label className="text-sm font-medium">New Password</label>
                                <Input
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Enter new password"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Confirm Password</label>
                                <Input
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Confirm new password"
                                    required
                                />
                            </div>
                        </CardContent>
                        <CardFooter className="flex flex-col space-y-4">
                            <Button type="submit" className="w-full" disabled={loading}>
                                {loading ? "Resetting..." : "Reset Password"}
                            </Button>
                            <Link to="/login" className="text-sm text-center text-gray-600 hover:underline">
                                Back to Login
                            </Link>
                        </CardFooter>
                    </form>
                </Card>
            </div>
        );
    }

    // Render "Request Reset" Form (Default)
    return (
        <div className="flex items-center justify-center min-h-[70vh]">
            <Card className="w-full max-w-md">
                <CardHeader>
                    <CardTitle className="text-center">Reset Password</CardTitle>
                    <p className="text-center text-sm text-gray-500 mt-2">
                        Enter your email to receive reset instructions
                    </p>
                </CardHeader>
                <form onSubmit={handleRequestSubmit}>
                    <CardContent className="space-y-4">
                        {error && (
                            <div className="p-3 text-sm text-red-600 bg-red-50 rounded-md border border-red-200">
                                {error}
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Email Address</label>
                            <Input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email"
                                required
                            />
                        </div>
                    </CardContent>
                    <CardFooter className="flex flex-col space-y-4">
                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading ? "Sending..." : "Send Reset Link"}
                        </Button>
                        <p className="text-center text-sm text-gray-600">
                            Remember your password?{" "}
                            <Link to="/login" className="text-primary font-medium hover:underline">
                                Login
                            </Link>
                        </p>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}
