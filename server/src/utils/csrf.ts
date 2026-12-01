import { doubleCsrf } from 'csrf-csrf';
import { Request } from 'express';

const CSRF_SECRET = process.env.CSRF_SECRET || 'super-secret-csrf-key-change-me-in-production';
const COOKIE_NAME = 'x-csrf-cookie';

export const {
    doubleCsrfProtection, // This is the default CSRF protection middleware.
    generateCsrfToken, // This is the function that generates a token.
    validateRequest, // This is the function that validates a request.
} = doubleCsrf({
    getSecret: () => CSRF_SECRET,
    cookieName: COOKIE_NAME,
    cookieOptions: {
        httpOnly: true,
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
    },
    // The name of the header or body parameter that contains the CSRF token.
    getCsrfTokenFromRequest: (req: Request) => {
        return req.headers['x-csrf-token'];
    },
    // Optional: bind the CSRF token to a session identifier (e.g., user ID or session ID)
    getSessionIdentifier: (req: Request) => {
        // Bind to user ID if available, or just use a static string for guests 
        // (so it's stateless but still signed)
        // Note: binding to auth token or user ID is better security.
        return (req as any).user?.id || "";
    },
});
