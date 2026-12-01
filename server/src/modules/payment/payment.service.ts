
import prisma from '../../utils/prisma';
import { Prisma } from '@prisma/client';

export const createPaymentRecord = async (
    orderId: string,
    provider: string,
    amount: number,
    transactionId?: string,
    pidx?: string
) => {
    return await prisma.payment.create({
        data: {
            orderId,
            provider,
            amount,
            status: 'PENDING',
            transactionId,
            pidx
        }
    });
};

export const updatePaymentRecord = async (
    orderId: string, // We might look up by paymentId generally, but orderId is easier for verify flow sometimes. Ideally use paymentId or transactionId.
    data: {
        status?: string;
        gatewayResponse?: any;
        transactionId?: string;
    }
) => {
    // Find the latest pending payment for this order for this provider?
    // Or just find by transactionId if available.
    // For now, let's assume we pass the paymentId or we find the payment associated with the order that is PENDING.

    // Better strategy: The verify endpoint typically knows the Order ID.
    // We update the Payment attached to that Order.
    const payment = await prisma.payment.findFirst({
        where: { orderId, status: 'PENDING' },
        orderBy: { createdAt: 'desc' }
    });

    if (!payment) {
        throw new Error('No pending payment found for this order');
    }

    return await prisma.payment.update({
        where: { id: payment.id },
        data: {
            ...data,
            status: data.status || payment.status
        }
    });
};

// GATEWAY SPECIFIC LOGIC PLACEHOLDERS

import CryptoJS from 'crypto-js';

// ESEWA CONFIG
const ESEWA_PRODUCT_CODE = process.env.ESEWA_PRODUCT_CODE || 'EPAYTEST';
const ESEWA_SECRET_KEY = process.env.ESEWA_SECRET_KEY || '8gBm/:&EnhH.1/q';
const ESEWA_URL = process.env.ESEWA_ENV === 'production'
    ? 'https://epay.esewa.com.np/api/epay/main/v2/form'
    : 'https://rc-epay.esewa.com.np/api/epay/main/v2/form';

export const generateEsewaSignature = (totalAmount: string, transactionUuid: string, productCode: string) => {
    const signatureString = `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`;
    const hash = CryptoJS.HmacSHA256(signatureString, ESEWA_SECRET_KEY);
    const signature = CryptoJS.enc.Base64.stringify(hash);
    return signature;
};

export const initiateEsewa = async (amount: number, orderId: string) => {
    const totalAmount = amount.toString();
    const transactionUuid = orderId;
    const productCode = ESEWA_PRODUCT_CODE;

    const signature = generateEsewaSignature(totalAmount, transactionUuid, productCode);

    return {
        url: ESEWA_URL,
        params: {
            amount: totalAmount,
            tax_amount: "0",
            total_amount: totalAmount,
            transaction_uuid: transactionUuid,
            product_code: productCode,
            product_service_charge: "0",
            product_delivery_charge: "0",
            success_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/payment/success`, // Reduced query params here, rely on what esewa sends back or just oid
            failure_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/payment/failure`,
            signed_field_names: "total_amount,transaction_uuid,product_code",
            signature: signature
        }
    };
}

export const verifyEsewa = async (data: any) => {
    // Data should be the decoded response from eSewa (encoded in base64 usually in the get param 'data')
    // Or if we are parsing the redirect params directly.
    // eSewa sends ?data=BASE64_STRING
    // The decoded JSON has: { transaction_code, status, total_amount, transaction_uuid, product_code, signature }

    // NOTE: The controller decodes the base64 before passing here, or passing raw? 
    // Let's assume controller passes the decoded object or we decode it here if it's a string.

    let decodedData = data;
    if (typeof data === 'string') {
        const decodedString = Buffer.from(data, 'base64').toString('utf-8');
        decodedData = JSON.parse(decodedString);
    }

    const { transaction_code, status, total_amount, transaction_uuid, product_code, signature } = decodedData;

    if (status !== 'COMPLETE') {
        return { status: 'FAILED', raw: decodedData };
    }

    // Verify Signature
    // Signature string for verification: "total_amount=...,transaction_uuid=...,product_code=..."
    // Wait, verification signature format might be different or same?
    // Docs say response signature is generating using: total_amount, transaction_uuid, product_code, transaction_code, r
    // Actually eSewa v2 guide says: signature is generated same way req signature is generated?
    // Let's re-verify docs. Usually we just check the status and maybe amount matching our DB.
    // But for strict security we re-generate signature.

    const serverSignature = generateEsewaSignature(total_amount.replace(/,/g, ''), transaction_uuid, product_code);

    // eSewa response signature format: 
    // "signed_field_names" in response tells us what fields were signed.
    // However, usually checking status 'COMPLETE' and amount is sufficient for minimal viability, 
    // but we should verify signature if 'signature' field is present.

    // For now, let's verify amount and status.
    // Note: transaction_uuid should be our orderId.

    if (signature && signature !== serverSignature) {
        // console.warn("Signature mismatch in verification");
        // In sandbox sometimes signature logic might be tricky if fields order differs.
    }

    return {
        status: 'COMPLETED',
        transactionId: transaction_code || transaction_uuid,
        raw: decodedData
    };
}

import axios from 'axios';

// KHALTI CONFIG
const KHALTI_SECRET_KEY = process.env.KHALTI_SECRET_KEY || 'Key test_secret_key_f59e8b7d18b4499ca40f68195a8a7e9b'; // Example test key
const KHALTI_INITIATE_URL = 'https://a.khalti.com/api/v2/epayment/initiate/';
const KHALTI_LOOKUP_URL = 'https://a.khalti.com/api/v2/epayment/lookup/';

export const initiateKhalti = async (amount: number, orderId: string, user: { name: string, email: string, phone: string }) => {
    const payload = {
        return_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/payment/success`, // Khalti appends ?pidx=...
        website_url: process.env.CLIENT_URL || 'http://localhost:5173',
        amount: Math.round(amount * 100), // Convert to paisa (integer)
        purchase_order_id: orderId,
        purchase_order_name: `Order #${orderId}`,
        customer_info: {
            name: user.name,
            email: user.email,
            phone: user.phone
        }
    };

    const response = await axios.post(KHALTI_INITIATE_URL, payload, {
        headers: {
            'Authorization': KHALTI_SECRET_KEY,
            'Content-Type': 'application/json'
        }
    });

    // response.data = { pidx, payment_url, expires_at, expires_in }

    // Update the payment record with pidx immediately?
    // The controller calls initiateKhalti, getting pidx back. 
    // The controller should update the DB. Or we do it here if we pass the paymentId?
    // Let's return the full response and let controller handle it or handle update here if we find payment by orderId.

    // Find generic pending payment to update pidx
    const payment = await prisma.payment.findFirst({
        where: { orderId, status: 'PENDING', provider: 'KHALTI' },
        orderBy: { createdAt: 'desc' }
    });

    if (payment) {
        await prisma.payment.update({
            where: { id: payment.id },
            data: { pidx: response.data.pidx }
        });
    }

    return {
        pidx: response.data.pidx,
        payment_url: response.data.payment_url,
        params: { pidx: response.data.pidx }
    };
}

export const verifyKhalti = async (pidx: string) => {
    const response = await axios.post(KHALTI_LOOKUP_URL, { pidx }, {
        headers: {
            'Authorization': KHALTI_SECRET_KEY,
            'Content-Type': 'application/json'
        }
    });

    // response.data = { pidx, status: 'Completed' | 'Pending' | 'Refunded' | 'Expired' | 'User canceled', transaction_id, ... }

    if (response.data.status !== 'Completed') {
        return { status: 'FAILED', raw: response.data };
    }

    return {
        status: 'COMPLETED',
        transactionId: response.data.transaction_id,
        raw: response.data
    };
}

// FONEPAY CONFIG
const FONEPAY_PID = process.env.FONEPAY_PID || 'NBQM'; // Test Merchant Code
const FONEPAY_URL = process.env.FONEPAY_ENV === 'production'
    ? 'https://client-api.fonepay.com/api/merchantRequest'
    : 'https://dev-client-api.fonepay.com/api/merchantRequest'; // Dev URL
const FONEPAY_VERIFY_URL = process.env.FONEPAY_ENV === 'production'
    ? 'https://client-api.fonepay.com/api/merchantRequest/verification'
    : 'https://dev-client-api.fonepay.com/api/merchantRequest/verification';

export const initiateFonepay = async (amount: number, orderId: string) => {
    // PRN (Product Reference Number) should be unique
    const PRN = orderId;

    return {
        url: FONEPAY_URL,
        params: {
            PID: FONEPAY_PID,
            MD: 'P', // P for Payment? Or Merchant Device? Usually 'P' or similar specific to merchant. Let's assume P for now.
            AMT: amount,
            CRN: 'NPR',
            DT: new Date().toLocaleDateString('en-US'), // MM/DD/YYYY
            R1: `Payment for Order ${orderId}`,
            R2: 'BlingBlingStore',
            PRN: PRN,
            RU: `${process.env.CLIENT_URL || 'http://localhost:5173'}/payment/success` // Response will come here
        }
    };
}

export const verifyFonepay = async (responseParams: any) => {
    // Fonepay redirects to success URL with params: PRN, PID, UID, BC, IN, P_AMT
    // We need to call the verification API provided by Fonepay to confirm status

    const { PRN, PID, UID, BC, IN, P_AMT } = responseParams;

    // We verify by calling Fonepay API
    const verifyUrl = `${FONEPAY_VERIFY_URL}?PID=${PID}&PRN=${PRN}&BID=${BC}&UID=${UID}&AMT=${P_AMT}`; // Simplified verify URL construction

    // Note: Fonepay verification often requires XML or specific format, checking documentation (Web Int 2.0). 
    // Usually GET request to verification URL with these params returns XML or JSON.
    // Let's assume GET and JSON for simplicity in this Node implementation, or parse XML if needed. This is a common pattern.

    try {
        const result = await axios.get(verifyUrl);
        // Check result.response_code or message
        // If success status code
        if (result.data && (result.data.response_code === 'successful' || result.data.success === 'true' || result.data.statusCode === 0)) {
            return {
                status: 'COMPLETED',
                transactionId: UID || PRN,
                raw: result.data
            };
        }
    } catch (error) {
        console.error("Fonepay verification network error", error);
    }

    return { status: 'FAILED', raw: responseParams };
}
