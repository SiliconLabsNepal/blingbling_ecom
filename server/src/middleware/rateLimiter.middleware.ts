import rateLimit from 'express-rate-limit';

// Strict rate limit for authentication endpoints (login, register, password reset)
// Prevents brute-force attacks
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // 1000 requests - effectively disabled for dev
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
    standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
    legacyHeaders: false, // Disable `X-RateLimit-*` headers
    // Skip successful requests (only count failed attempts)
    skipSuccessfulRequests: true,
});

// General API rate limit for public endpoints
// Prevents general API abuse
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per window per IP
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
    standardHeaders: true,
    legacyHeaders: false,
});

// More lenient limit for authenticated users
// Higher limits for logged-in users making wishlist/cart operations
export const userLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // 200 requests per window per IP
    message: 'Request limit exceeded. Please slow down.',
    standardHeaders: true,
    legacyHeaders: false,
});

// Stricter limit for write operations (create, update, delete)
// Prevents spam and abuse of resource-intensive operations
export const writeLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10, // 10 write requests per minute per IP
    message: 'Too many write operations. Please slow down.',
    standardHeaders: true,
    legacyHeaders: false,
});

// Very strict limit for admin operations
// Extra protection for sensitive admin actions
export const adminLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 500, // 500 requests per window (higher because admins need more access)
    message: 'Admin rate limit exceeded.',
    standardHeaders: true,
    legacyHeaders: false,
});
