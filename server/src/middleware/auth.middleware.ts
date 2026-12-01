
import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import prisma from '../utils/prisma';

// Augment Express Request type globally to include user property
declare global {
    namespace Express {
        interface Request {
            user?: any;
        }
    }
}

export interface AuthRequest extends Request {
    user?: any;
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
    // Try to get token from httpOnly cookie first, then fall back to Authorization header
    let token = req.cookies?.token;

    if (!token) {
        const authHeader = req.headers.authorization;
        if (authHeader) {
            token = authHeader.split(' ')[1];
        }
    }

    if (!token) {
        return res.status(401).json({ message: 'No token provided' });
    }

    try {
        const decoded: any = verifyToken(token);
        const user = await prisma.user.findUnique({ where: { id: decoded.id } });

        if (!user) {
            return res.status(401).json({ message: 'Invalid token' });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Invalid token' });
    }
};

export const authenticateOptional = async (req: AuthRequest, res: Response, next: NextFunction) => {
    // Try to get token from httpOnly cookie first, then fall back to Authorization header
    let token = req.cookies?.token;

    if (!token) {
        const authHeader = req.headers.authorization;
        if (authHeader) {
            token = authHeader.split(' ')[1];
        }
    }

    if (!token) {
        // No token, proceed as guest
        return next();
    }

    try {
        const decoded: any = verifyToken(token);
        const user = await prisma.user.findUnique({ where: { id: decoded.id } });

        if (user) {
            req.user = user;
        }
        // If token invalid or user not found, just proceed as guest (or should we fail?)
        // If a token is provided but invalid, usually we might want to tell the user.
        // But for "Optional" it might be better to just ignore invalid tokens and treat as guest.
        // However, if the user *thinks* they are logged in but their token is expired, they might want to know.
        // But the requirement is to fix "Guest checkout", so normally a guest won't have a token.
        // If they have a token, they are likely trying to be authenticated.

        // Let's stick to: if token is present, verify it. If invalid, maybe just ignore it for now to be safe for "guest" flow compatibility?
        // Actually, if I send a bad token, `verifyToken` throws.

        next();
    } catch (error) {
        // Token present but invalid. Treat as guest.
        next();
    }
};

export const authorize = (roles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Forbidden: Insufficient rights' });
        }

        next();
    };
};
