
export const getOrderConfirmationTemplate = (order: any, user: any) => {
    const itemsList = order.items.map((item: any) => `
        <div style="padding: 10px; border-bottom: 1px solid #eee;">
            <p style="margin: 0; font-weight: bold;">${item.product?.name || 'Product'}</p>
            <p style="margin: 0; color: #666;">Qty: ${item.quantity} x Rs. ${item.price}</p>
        </div>
    `).join('');

    return `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
            <h2 style="color: #333;">Order Confirmation</h2>
            <p>Hi ${user.name !== 'Customer' ? user.name : (order.shippingAddress?.fullName || 'Customer')},</p>
            <p>Thank you for your order! We have received it and are getting it ready.</p>
            
            <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0;">
                <h3 style="margin-top: 0;">Order #${order.id}</h3>
                <p>Status: <strong>${order.status}</strong></p>
                <p>Total: <strong>Rs. ${order.total}</strong></p>
            </div>

            <h3>Order Summary</h3>
            ${itemsList}

            <p style="margin-top: 20px;">We will notify you when your order is shipped.</p>
            <p>Thanks,<br/>BlingBlingStore Team</p>
        </div>
    `;
};

export const getStatusUpdateTemplate = (order: any, user: any, status: string) => {
    return `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
            <h2 style="color: #333;">Order Update</h2>
            <p>Hi ${user.name},</p>
            <p>Good news! Your order <strong>#${order.id}</strong> has been updated.</p>
            
            <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-left: 4px solid #007bff;">
                <h3 style="margin-top: 0;">New Status: ${status}</h3>
            </div>

            <p>You can check the details in your account dashboard.</p>
            <p>Thanks,<br/>BlingBlingStore Team</p>
        </div>
    `;
};

export const getOrderCancellationTemplate = (order: any, user: any) => {
    return `
    <div style="font-family: Arial, sans-serif; color: #333;">
        <h1>Order Cancelled</h1>
        <p>Hi ${user.name},</p>
        <p>Your order <strong>#${order.id}</strong> has been cancelled as requested.</p>
        <p>If you have already paid, a refund will be processed shortly.</p>
        <p>We hope to serve you again soon!</p>
    </div>
    `;
};

export const getReturnRequestTemplate = (order: any, user: any, reason: string) => {
    return `
    <div style="font-family: Arial, sans-serif; color: #333;">
        <h1>Return Request Received</h1>
        <p>Hi ${user.name},</p>
        <p>We have received your return request for order <strong>#${order.id}</strong>.</p>
        <p><strong>Reason:</strong> ${reason}</p>
        <p>Our team will review your request and get back to you shortly.</p>
    </div>
    `;
};

export const getAdminNewOrderTemplate = (order: any) => {
    return `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
            <h2 style="color: #d9534f;">New Order Alert</h2>
            <p>A new order has been placed!</p>
            
            <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0;">
                <h3 style="margin-top: 0;">Order #${order.id}</h3>
                <p>Customer: ${order.user?.name || order.shippingAddress?.fullName || 'Guest'} (${order.user?.email || order.shippingAddress?.email || 'No Email'})</p>
                <p>Phone: ${order.shippingAddress?.phone || 'N/A'}</p>
                <p>Total: <strong>Rs. ${order.total}</strong></p>
                <p>Payment: ${order.paymentMethod} (${order.paymentStatus})</p>
            </div>

            <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/admin/orders/${order.id}" style="display: inline-block; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">View Order</a>
        </div>
    `;
};

export const getAdminOrderCancellationTemplate = (order: any) => {
    return `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
            <h2 style="color: #d9534f;">Order Cancelled by User</h2>
            <p>Order <strong>#${order.id}</strong> has been cancelled by the customer.</p>
            
            <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0;">
                <p>Customer: ${order.user?.name || 'Guest'} (${order.user?.email || 'No Email'})</p>
                <p>Reason: User requested cancellation</p>
            </div>

            <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/admin/orders/${order.id}" style="display: inline-block; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">View Order</a>
        </div>
    `;
};

export const getAdminReturnRequestTemplate = (order: any, reason: string) => {
    return `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
            <h2 style="color: #d9534f;">New Return Request</h2>
            <p>A return request has been submitted for Order <strong>#${order.id}</strong>.</p>
            
            <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0;">
                <p>Customer: ${order.user?.name || 'Guest'} (${order.user?.email || 'No Email'})</p>
                <p><strong>Reason:</strong> ${reason}</p>
            </div>

            <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/admin/orders/${order.id}" style="display: inline-block; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">View Return Request</a>
        </div>
    `;
};

export const getReturnApprovedTemplate = (order: any, user: any) => {
    return `
    <div style="font-family: Arial, sans-serif; color: #333;">
        <h1>Return Approved</h1>
        <p>Hi ${user.name},</p>
        <p>Great news! Your return request for order <strong>#${order.id}</strong> has been approved.</p>
        <p>We have processed your refund/exchange as requested.</p>
        <p>If you requested a refund, it will appear in your account shortly.</p>
        <p>Thanks,<br/>BlingBlingStore Team</p>
    </div>
    `;
};

export const getReturnRejectedTemplate = (order: any, user: any) => {
    return `
    <div style="font-family: Arial, sans-serif; color: #333;">
        <h1>Return Request Update</h1>
        <p>Hi ${user.name},</p>
        <p>We have reviewed your return request for order <strong>#${order.id}</strong>.</p>
        <p>Unfortunately, we are unable to approve your return request at this time.</p>
        <p>Please contact support if you have any questions.</p>
        <p>Thanks,<br/>BlingBlingStore Team</p>
    </div>
    `;
};

export const getPasswordResetTemplate = (resetLink: string) => {
    return `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
            <h2 style="color: #333;">Password Reset Request</h2>
            <p>You requested a password reset for your BlingBlingStore account.</p>
            <p>Click the button below to reset your password. This link will expire in 1 hour.</p>

            <div style="text-align: center; margin: 30px 0;">
                <a href="${resetLink}" style="display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a>
            </div>

            <p style="color: #666; font-size: 14px;">If you didn't request this, you can safely ignore this email.</p>
            <p style="color: #666; font-size: 14px; margin-top: 20px;">Or copy this link to your browser:<br/>${resetLink}</p>

            <p>Thanks,<br/>BlingBlingStore Team</p>
        </div>
    `;
};
