
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import prisma from '../../utils/prisma';
import { signToken } from '../../utils/jwt';
import { Role } from '@prisma/client';
import { sendPasswordResetEmail, sendAccountDeletionOTP } from '../../services/notification.service';

export const register = async (email: string, password: string, firstName: string, lastName: string) => {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
        throw new Error('User already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 8);
    const name = `${firstName} ${lastName}`.trim();

    const user = await prisma.user.create({
        data: {
            email,
            password: hashedPassword,
            firstName,
            lastName,
            name,
            role: Role.CUSTOMER,
        },
    });

    const token = signToken({ id: user.id, email: user.email, role: user.role });

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, token };
};

export const login = async (email: string, password: string) => {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
        throw new Error('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        throw new Error('Invalid credentials');
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role });

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, token };
};


// Get user profile with addresses
export const getMe = async (userId: string) => {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
            addresses: true
        }
    });

    if (!user) {
        throw new Error('User not found');
    }

    // Remove password from response
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
};

// Update user profile
export const updateProfile = async (
    userId: string,
    data: { firstName?: string; lastName?: string; email?: string; profilePicture?: string }
) => {
    // If email is being changed, check if it's already taken
    if (data.email) {
        const existingUser = await prisma.user.findUnique({
            where: { email: data.email }
        });
        if (existingUser && existingUser.id !== userId) {
            throw new Error('Email already in use');
        }
    }

    const updateData: any = { ...data };
    if (data.firstName || data.lastName) {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        const firstName = data.firstName || user?.firstName || "";
        const lastName = data.lastName || user?.lastName || "";
        updateData.name = `${firstName} ${lastName}`.trim();
    }

    const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: updateData,
        include: {
            addresses: true
        }
    });

    const { password, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword;
};

// Change password
export const changePassword = async (
    userId: string,
    oldPassword: string,
    newPassword: string
) => {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
        throw new Error('User not found');
    }

    // Verify old password
    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
        throw new Error('Current password is incorrect');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 8);

    // Update password
    await prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword }
    });

    return { message: 'Password updated successfully' };
};

export const requestPasswordReset = async (email: string) => {
    const user = await prisma.user.findUnique({ where: { email } });

    // For security reasons, don't reveal if user exists or not
    if (!user) {
        return { message: 'If an account with that email exists, we have sent a password reset link.' };
    }

    // Generate token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Set expiry (e.g., 1 hour)
    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000);

    // Save hashed token and expiry to DB
    await prisma.user.update({
        where: { id: user.id },
        data: {
            resetToken: resetTokenHash,
            resetTokenExpiry
        }
    });

    // Send email with unhashed token
    // Determine frontend URL (should be in env or derive from origin if possible, but service doesn't know origin)
    // Assuming environment variable or default
    const frontendUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173';
    const resetLink = `${frontendUrl}/password-reset?token=${resetToken}`;

    try {
        await sendPasswordResetEmail(email, resetLink);
    } catch (error) {
        // If email fails, rollback token?
        // Or just log it. If we rollback, we might reveal user existence if we throw.
        // Better to just log.
        console.error('Failed to send reset email:', error);

        // Clean up token so user isn't stuck in reset mode (optional)
        await prisma.user.update({
            where: { id: user.id },
            data: {
                resetToken: null,
                resetTokenExpiry: null
            }
        });

        throw new Error('There was an error sending the email. Please try again later.');
    }

    return { message: 'If an account with that email exists, we have sent a password reset link.' };
};

export const resetPassword = async (token: string, newPassword: string) => {
    // Hash token to compare with DB
    const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await prisma.user.findFirst({
        where: {
            resetToken: resetTokenHash,
            resetTokenExpiry: {
                gt: new Date()
            }
        }
    });

    if (!user) {
        throw new Error('Invalid or expired password reset token');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 8);

    // Update password and clear reset token
    await prisma.user.update({
        where: { id: user.id },
        data: {
            password: hashedPassword,
            resetToken: null,
            resetTokenExpiry: null
        }
    });

    return { message: 'Password has been reset successfully' };
};

// Request account deletion OTP
export const requestDeletionOTP = async (userId: string, email: string) => {
    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Hash OTP
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    // Set expiry (10 minutes)
    const expiry = new Date(Date.now() + 10 * 60 * 1000);

    // Save to DB
    await prisma.user.update({
        where: { id: userId },
        data: {
            deletionToken: otpHash,
            deletionTokenExpiry: expiry
        }
    });

    // Send email
    // We reuse sendPasswordResetEmail logic kind of, but need a new template
    // For now, I'll send a generic email or create a new template function
    // Let's assume we add a new template function next.
    // Ideally we should import `sendDeletionOTPEmail` from notification service.
    // I will mock it here or add it to notification service in next step.
    // For now, I will use a placeholder comment and do the notification service update next.
    // Actually, I can't leave it broken. I'll import `sendDeletionOTPEmail` and assume I'll add it.

    // Check imports first? I dont have it.
    // I'll return the OTP for dev/test if email fails? No, security risk.
    // I will add the call `await sendAccountDeletionOTP(email, otp)`
    // and I need to update notification service first.

    // Wait, let's just do the DB part and I'll add the email part in a separate edit to notification service.
    // I will return "OTP sent" message.

    try {
        await sendAccountDeletionOTP(email, otp);
    } catch (error) {
        console.error('Failed to send deletion OTP:', error);
        throw new Error('Failed to send verification code');
    }

    return { message: 'Verification code sent to your email' };
};

export const deleteAccount = async (userId: string, otp: string) => {
    // Verify OTP
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user || !user.deletionToken || !user.deletionTokenExpiry) {
        throw new Error('No deletion request found');
    }

    if (user.deletionToken !== otpHash) {
        throw new Error('Invalid verification code');
    }

    if (new Date() > user.deletionTokenExpiry) {
        throw new Error('Verification code expired');
    }

    // Usage of transaction to ensure atomicity
    await prisma.$transaction(async (tx) => {
        // 1. Unlink orders (Keep the sales record, but remove user reference)
        // Note: The order's `shippingAddress` JSON usually contains a snapshot of the address,
        // which might still have PII. GDPR compliance might require scrubbing that too,
        // but for now we unlink the relational link.
        await tx.order.updateMany({
            where: { userId },
            data: { userId: null }
        });

        // 2. Delete dependency data
        // Address, Reviews, Wishlist, Cart
        // Note: Check schema if Cascade delete is set. If not, delete manually.
        // Based on analysis: Wishlist/Cart cascade. Address/Reviews do not.

        await tx.address.deleteMany({ where: { userId } });
        await tx.review.deleteMany({ where: { userId } });

        // Cart and Wishlist have onDelete: Cascade in schema, but we can double tap to be sure
        // or just let the User delete handle it if cascade works.
        // Given earlier check, Address/Review didn't have cascade.

        // 3. Delete the user
        await tx.user.delete({
            where: { id: userId }
        });
    });

    return { message: 'Account deleted successfully' };
};
