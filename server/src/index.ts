import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import authRoutes from './modules/auth/auth.routes';
import adminRoutes from './modules/admin/admin.routes';
import productRoutes from './modules/products/product.routes';
import orderRoutes from './modules/order/order.routes';
import wishlistRoutes from './modules/wishlist/wishlist.routes';
import cartRoutes from './routes/cart.routes';
import discountRoutes from './modules/discount/discount.routes';
import paymentRoutes from './modules/payment/payment.routes';

const app = express();

// CORS configuration - allow production, Vercel preview/prod URLs, and local development
const normalizeOrigin = (url?: string) => url?.replace(/\/+$/, '');
const allowedOrigins = [
    normalizeOrigin(process.env.FRONTEND_URL) || 'https://blingblingstore.vercel.app',
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined,
    'https://blingbling-store.vercel.app',
    'http://localhost:5173', // Vite dev server
    'http://localhost:4173', // Vite preview server
    'http://localhost:3000',
].filter(Boolean) as string[];

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps, Postman, or server-to-server)
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true
}));

// Trust proxy - required for secure cookies behind Load Balancer (Render, Northflank, etc)
app.set('trust proxy', 1);

const PORT = process.env.PORT || 5001;

// Global rate limiter - very high limit as a safety net
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // 1000 requests per window per IP
    message: 'Too many requests. Please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
});

// Middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"], // Allow inline scripts for now (adjust as needed)
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"], // Allow images from https sources
        },
    },
    crossOriginResourcePolicy: { policy: "cross-origin" }, // Allow cross-origin resource sharing
}));
app.use(globalLimiter); // Global rate limiting
app.use(cookieParser()); // Parse cookies (Must be before CSRF)

// Security Middleware
import hpp from 'hpp';
import { xssSanitizer } from './middleware/security.middleware';
import { doubleCsrfProtection, generateCsrfToken } from './utils/csrf';

// Prevent HTTP Parameter Pollution
app.use(hpp());

// Sanitize inputs (XSS)
app.use(xssSanitizer);

// // CSRF Token Endpoint (Must be before global CSRF protection if protection covers GET, but usually it doesn't)
// app.get('/api/csrf-token', (req, res) => {
//     // generateToken(req, res) might be needed, but check signature. 
//     // Usually generateToken returns the token string.
//     try {
//         const token = generateCsrfToken(req, res);
//         res.json({ csrfToken: token });
//     } catch (err) {
//         res.status(500).json({ error: 'CSRF Token Generation Error' });
//     }
// });

// // Apply CSRF Protection to all state-changing methods
// // Exclude public auth endpoints that don't need session-based CSRF protection
// app.use((req, res, next) => {
//     const excludedPaths = ['/auth/login', '/auth/register'];
//     if (excludedPaths.includes(req.path)) {
//         return next();
//     }
//     doubleCsrfProtection(req, res, next);
// });

// app.use(express.json());

// // Health check endpoint
// app.get('/health', (req, res) => {
//     res.json({ status: 'ok', message: 'Server is running' });
// });

// // Routes
// app.use('/auth', authRoutes);
// app.use('/admin', adminRoutes);
// app.use('/products', productRoutes);
// app.use('/orders', orderRoutes);
// app.use('/wishlist', wishlistRoutes);
// app.use('/cart', cartRoutes);
// app.use('/discounts', discountRoutes);
// app.use('/payment', paymentRoutes);

const apiRouter = express.Router();

// CSRF Token Endpoint -> becomes /api/csrf-token
apiRouter.get('/csrf-token', (req, res) => {
    try {
        const token = generateCsrfToken(req, res);
        res.json({ csrfToken: token });
    } catch (err) {
        res.status(500).json({ error: 'CSRF Token Generation Error' });
    }
});

// Exclude login & register from CSRF (req.path inside apiRouter is still /auth/login)
apiRouter.use((req, res, next) => {
    const excludedPaths = ['/auth/login', '/auth/register'];
    if (excludedPaths.includes(req.path)) {
        return next();
    }
    doubleCsrfProtection(req, res, next);
});

apiRouter.use(express.json());

// Health check -> becomes /api/health
apiRouter.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Server is running' });
});

// All API routes -> /api/auth, /api/products, /api/cart, etc.
apiRouter.use('/auth', authRoutes);
apiRouter.use('/admin', adminRoutes);
apiRouter.use('/products', productRoutes);
apiRouter.use('/orders', orderRoutes);
apiRouter.use('/wishlist', wishlistRoutes);
apiRouter.use('/cart', cartRoutes);
apiRouter.use('/discounts', discountRoutes);
apiRouter.use('/payment', paymentRoutes);

app.use('/api', apiRouter);


// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Error:', err?.message || err);

    // Handle CSRF errors specifically
    if (err.code === 'EBADCSRFTOKEN') {
        return res.status(403).json({
            error: 'CSRF Validation Failed',
            message: 'Invalid or missing CSRF token'
        });
    }

    // Don't leak error details in production
    res.status(err.status || 500).json({
        error: process.env.NODE_ENV === 'production'
            ? 'Internal server error'
            : (err.message || 'Internal server error')
    });
});

if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        if (process.env.NODE_ENV !== 'production') {
            console.log(`Server is running on port ${PORT}`);
        }
    });
}

export default app;
