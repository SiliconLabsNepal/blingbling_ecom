import nodemailer from 'nodemailer';
import {
    getOrderConfirmationTemplate,
    getStatusUpdateTemplate,
    getAdminNewOrderTemplate,
    getOrderCancellationTemplate,
    getReturnRequestTemplate,
    getAdminOrderCancellationTemplate,
    getAdminReturnRequestTemplate,
    getReturnApprovedTemplate,
    getReturnRejectedTemplate,
    getPasswordResetTemplate
} from '../utils/email-templates';

// Configure Transporter
// In production, these should be securely set in .env
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.zoho.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

const sendEmail = async (to: string, subject: string, html: string) => {
    // If no credentials, just log (Dev Mode)
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.log(`[EMAIL-MOCK] 
        To: ${to}
        Subject: ${subject}
        Content (Preview): ${html.substring(0, 100)}...
        -------------------------`);
        return;
    }

    try {
        await transporter.sendMail({
            from: process.env.SMTP_FROM || '"BlingBlingStore" <no-reply@blingblingstore.com>',
            to,
            subject,
            html,
        });
    } catch (error) {
        console.error('[EMAIL] Error sending email:', error);
    }
};

export const sendOrderConfirmation = async (email: string, order: any) => {
    const html = getOrderConfirmationTemplate(order, order.user || { name: 'Customer' });
    await sendEmail(email, `Order Confirmation #${order.id}`, html);
};

export const sendStatusUpdate = async (email: string, order: any, status: string) => {
    const html = getStatusUpdateTemplate(order, order.user || { name: 'Customer' }, status);
    await sendEmail(email, `Order Update #${order.id}: ${status}`, html);
};

export const sendOrderCancellation = async (email: string, order: any) => {
    const html = getOrderCancellationTemplate(order, order.user || { name: 'Customer' });
    await sendEmail(email, `Order Cancelled #${order.id}`, html);
};

export const sendReturnRequest = async (email: string, order: any, reason: string) => {
    const html = getReturnRequestTemplate(order, order.user || { name: 'Customer' }, reason);
    await sendEmail(email, `Return Request Received #${order.id}`, html);
};

export const sendAdminNewOrderAlert = async (order: any) => {
    // Hardcoded admin email for now, or fetch from env
    const adminEmail = process.env.ADMIN_EMAIL || 'connect@digiminds.net';
    const html = getAdminNewOrderTemplate(order);
    await sendEmail(adminEmail, `[ADMIN] New Order #${order.id}`, html);
};

export const sendAdminOrderCancellationAlert = async (order: any) => {
    const adminEmail = process.env.ADMIN_EMAIL || 'connect@digiminds.net';
    const html = getAdminOrderCancellationTemplate(order);
    await sendEmail(adminEmail, `[ADMIN] Order Cancelled #${order.id}`, html);
};

export const sendAdminReturnRequestAlert = async (order: any, reason: string) => {
    const adminEmail = process.env.ADMIN_EMAIL || 'connect@digiminds.net';
    const html = getAdminReturnRequestTemplate(order, reason);
    await sendEmail(adminEmail, `[ADMIN] Return Request #${order.id}`, html);
};

export const sendReturnApproved = async (email: string, order: any) => {
    const html = getReturnApprovedTemplate(order, order.user || { name: 'Customer' });
    await sendEmail(email, `Return Approved #${order.id}`, html);
};

export const sendReturnRejected = async (email: string, order: any) => {
    const html = getReturnRejectedTemplate(order, order.user || { name: 'Customer' });
    await sendEmail(email, `Return Request Update #${order.id}`, html);
};

export const sendPasswordResetEmail = async (email: string, resetLink: string) => {
    const html = getPasswordResetTemplate(resetLink);
    await sendEmail(email, 'Reset Your Password', html);
};

export const sendAccountDeletionOTP = async (email: string, otp: string) => {
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
            <h2 style="color: #d9534f;">Account Deletion Request</h2>
            <p>You requested to delete your BlingBlingStore account.</p>
            <p>Please use the following code to confirm this action:</p>
            
            <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; text-align: center;">
                <span style="font-size: 24px; font-weight: bold; letter-spacing: 5px;">${otp}</span>
            </div>

            <p>This code will expire in 10 minutes.</p>
            <p style="color: #666; font-size: 14px;">If you didn't request this, please change your password immediately.</p>
            <p>Thanks,<br/>BlingBlingStore Team</p>
        </div>
    `;
    await sendEmail(email, 'Verify Account Deletion', html);
};
