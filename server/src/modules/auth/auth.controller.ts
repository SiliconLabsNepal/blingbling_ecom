
import { Request, Response } from 'express';
import * as authService from './auth.service';
import { uploadProfilePicture, deleteProfilePicture } from '../../services/storage.service';
// Import to ensure Express.Request type augmentation is loaded
import '../../middleware/auth.middleware';

const isProduction = (req?: Request) => {
    // Explicitly check for development environment first
    if (process.env.NODE_ENV === 'development') return false;

    // Check NODE_ENV for production
    if (process.env.NODE_ENV === 'production') return true;

    // Check if FRONTEND_URL is set and NOT localhost
    // This is the problematic part for local dev if you use prod URL in .env
    // We add a check for the Referer/Origin header to see if it's actually coming from localhost
    const origin = req?.get('origin') || req?.get('referer') || '';
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
        return false;
    }

    // Check if FRONTEND_URL is set and not localhost (legacy check)
    if (process.env.FRONTEND_URL && !process.env.FRONTEND_URL.includes('localhost')) return true;

    // Check request host for production domains
    if (req) {
        const host = req.get('host') || '';
        if (host.includes('.code.run') || host.includes('.onrender.com') || host.includes('.railway.app') || host.includes('.vercel.app')) {
            return true;
        }
    }

    return false;
};

const getCookieConfig = (req?: Request) => ({
    httpOnly: true,
    secure: isProduction(req),
    sameSite: isProduction(req) ? ('none' as const) : ('lax' as const),
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
});

export const register = async (req: Request, res: Response) => {
    try {
        const { email, password, firstName, lastName } = req.body;
        const result = await authService.register(email, password, firstName, lastName);

        // Set JWT token in httpOnly cookie
        res.cookie('token', result.token, getCookieConfig(req));

        // Return user data without token
        res.status(201).json({ user: result.user });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;
        const result = await authService.login(email, password);

        // Set JWT token in httpOnly cookie
        res.cookie('token', result.token, getCookieConfig(req));

        // Return user data without token
        res.status(200).json({ user: result.user });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const getMe = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const user = await authService.getMe(req.user.id);
        res.status(200).json({ user });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const updateProfile = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const { firstName, lastName, email, profilePicture } = req.body;
        const user = await authService.updateProfile(req.user.id, { firstName, lastName, email, profilePicture });
        res.status(200).json({ user });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const uploadProfilePictureHandler = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // Get current user to check for existing profile picture
        const currentUser = await authService.getMe(req.user.id);

        // Delete old profile picture if exists
        if (currentUser.profilePicture) {
            await deleteProfilePicture(currentUser.profilePicture);
        }

        // Upload new profile picture
        const profilePictureUrl = await uploadProfilePicture(req.file, req.user.id);

        // Update user profile with new picture URL
        const user = await authService.updateProfile(req.user.id, {
            profilePicture: profilePictureUrl
        });

        res.status(200).json({ user });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const deleteProfilePictureHandler = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        // Get current user
        const currentUser = await authService.getMe(req.user.id);

        // Delete profile picture from storage if exists
        if (currentUser.profilePicture) {
            await deleteProfilePicture(currentUser.profilePicture);
        }

        // Update user profile to remove picture URL
        const user = await authService.updateProfile(req.user.id, {
            profilePicture: null as any
        });

        res.status(200).json({ user });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const changePassword = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const { oldPassword, newPassword } = req.body;
        const result = await authService.changePassword(req.user.id, oldPassword, newPassword);
        res.status(200).json(result);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const requestPasswordReset = async (req: Request, res: Response) => {
    try {
        const { email } = req.body;
        const result = await authService.requestPasswordReset(email);
        res.status(200).json(result);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const resetPassword = async (req: Request, res: Response) => {
    try {
        const { token, newPassword } = req.body;
        const result = await authService.resetPassword(token, newPassword);
        res.status(200).json(result);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const logout = async (req: Request, res: Response) => {
    try {
        // Clear the httpOnly cookie
        // Exclude maxAge from clearCookie options to ensure it expires immediately
        const { maxAge, ...cookieOptions } = getCookieConfig(req);
        res.clearCookie('token', cookieOptions);

        res.status(200).json({ message: 'Logged out successfully' });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

// Request account deletion
export const requestDeletionHandler = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        await authService.requestDeletionOTP(req.user.id, req.user.email);

        res.status(200).json({ message: 'Verification code sent to your email' });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const deleteAccountHandler = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { otp } = req.body;

        if (!otp) {
            return res.status(400).json({ message: 'Verification code is required' });
        }

        await authService.deleteAccount(req.user.id, otp);

        // Clear cookie after deletion
        const { maxAge, ...cookieOptions } = getCookieConfig(req);
        res.clearCookie('token', cookieOptions);

        res.status(200).json({ message: 'Account deleted successfully' });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};
