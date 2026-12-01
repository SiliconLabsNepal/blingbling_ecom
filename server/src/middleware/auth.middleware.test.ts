
import { Request, Response, NextFunction } from 'express';
import { authenticateOptional, AuthRequest } from './auth.middleware';
import * as jwtUtils from '../utils/jwt';
import prisma from '../utils/prisma';

// Mock dependencies
jest.mock('../utils/jwt');
jest.mock('../utils/prisma', () => ({
    user: {
        findUnique: jest.fn()
    }
}));

describe('authenticateOptional', () => {
    let mockReq: Partial<AuthRequest>;
    let mockRes: Partial<Response>;
    let next: NextFunction;

    beforeEach(() => {
        mockReq = {
            cookies: {},
            headers: {}
        };
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        next = jest.fn();
        jest.clearAllMocks();
    });

    it('should call next() without user if no token provided', async () => {
        await authenticateOptional(mockReq as AuthRequest, mockRes as Response, next);
        expect(next).toHaveBeenCalled();
        expect(mockReq.user).toBeUndefined();
    });

    it('should call next() and set user if valid token provided', async () => {
        mockReq.cookies = { token: 'valid-token' };
        (jwtUtils.verifyToken as jest.Mock).mockReturnValue({ id: 'user-123' });
        (prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'user-123', name: 'Test User' });

        await authenticateOptional(mockReq as AuthRequest, mockRes as Response, next);

        expect(next).toHaveBeenCalled();
        expect(mockReq.user).toBeDefined();
        expect(mockReq.user.id).toBe('user-123');
    });

    it('should call next() without user if invalid token provided', async () => {
        mockReq.cookies = { token: 'invalid-token' };
        (jwtUtils.verifyToken as jest.Mock).mockImplementation(() => {
            throw new Error('Invalid token');
        });

        await authenticateOptional(mockReq as AuthRequest, mockRes as Response, next);

        expect(next).toHaveBeenCalled();
        expect(mockReq.user).toBeUndefined();
    });

    it('should call next() without user if token is valid but user not found', async () => {
        mockReq.cookies = { token: 'valid-token-no-user' };
        (jwtUtils.verifyToken as jest.Mock).mockReturnValue({ id: 'user-404' });
        (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

        await authenticateOptional(mockReq as AuthRequest, mockRes as Response, next);

        expect(next).toHaveBeenCalled();
        expect(mockReq.user).toBeUndefined();
    });
});
