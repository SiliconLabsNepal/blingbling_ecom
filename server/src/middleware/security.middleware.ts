import { Request, Response, NextFunction } from 'express';
import sanitizeHtml from 'sanitize-html';

/**
 * Middleware to sanitize user input to prevent XSS attacks.
 * Uses sanitize-html to strip dangerous tags and attributes.
 */
export const xssSanitizer = (req: Request, res: Response, next: NextFunction) => {
    // Helper to sanitize a value recursively
    const sanitize = (value: any): any => {
        if (!value) return value;

        if (typeof value === 'string') {
            return sanitizeHtml(value, {
                allowedTags: [], // Strip all tags (strict sanitization for input fields)
                allowedAttributes: {},
            });
        }

        if (Array.isArray(value)) {
            return value.map(sanitize);
        }

        if (typeof value === 'object') {
            const cleanObj: any = {};
            for (const key in value) {
                if (Object.prototype.hasOwnProperty.call(value, key)) {
                    cleanObj[key] = sanitize(value[key]);
                }
            }
            return cleanObj;
        }

        return value;
    };

    // Sanitize body, query, and params
    if (req.body) req.body = sanitize(req.body);
    if (req.query) req.query = sanitize(req.query);
    if (req.params) req.params = sanitize(req.params);

    next();
};
