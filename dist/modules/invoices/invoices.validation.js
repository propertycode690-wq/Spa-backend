"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refundQuerySchema = exports.updateRefundStatusSchema = exports.createRefundSchema = exports.cancelInvoiceSchema = exports.invoiceQuerySchema = exports.updateInvoiceSchema = exports.addInvoiceItemSchema = exports.createInvoiceSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
exports.createInvoiceSchema = zod_1.z.preprocess((val) => {
    if (val && typeof val === 'object') {
        const sanitized = { ...val };
        if (sanitized.appointmentId && typeof sanitized.appointmentId === 'object') {
            const nested = sanitized.appointmentId;
            sanitized.appointmentId = nested.appointmentId || nested.id || String(nested);
        }
        if (sanitized.clientId && typeof sanitized.clientId === 'string') {
            const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sanitized.clientId);
            if (!isUuid) {
                sanitized.clientId = null;
            }
        }
        return sanitized;
    }
    return val;
}, zod_1.z
    .object({
    appointmentId: zod_1.z.string().uuid('Invalid appointmentId UUID').optional().nullable(),
    clientId: zod_1.z.string().uuid('Invalid clientId UUID').optional().nullable(),
    clientName: zod_1.z.string().optional().nullable(),
    clientPhone: zod_1.z.string().optional().nullable(),
    phone: zod_1.z.string().optional().nullable(),
    date: zod_1.z.union([zod_1.z.string(), zod_1.z.date()]).optional().nullable(),
    invoiceNumber: zod_1.z.string().optional().nullable(),
    discount: zod_1.z.number().nonnegative('Discount cannot be negative').optional().default(0),
    loyaltyDiscount: zod_1.z.number().nonnegative('Loyalty discount cannot be negative').optional(),
    manualDiscountType: zod_1.z.enum(['PERCENTAGE', 'FIXED']).nullable().optional(),
    manualDiscountValue: zod_1.z.number().nonnegative('Manual discount value cannot be negative').optional(),
    manualDiscountAmount: zod_1.z.number().nonnegative('Manual discount amount cannot be negative').optional(),
    pointsRedeemed: zod_1.z.number().int().nonnegative().optional(),
    pointsEarned: zod_1.z.number().int().nonnegative().optional(),
    promoCode: zod_1.z.string().optional().nullable(),
    promoCodeId: zod_1.z.string().uuid().optional().nullable(),
    promoDiscount: zod_1.z.number().nonnegative().optional().default(0),
    vipDiscount: zod_1.z.number().nonnegative().optional().default(0),
    status: zod_1.z.enum([client_1.InvoiceStatus.DRAFT, client_1.InvoiceStatus.PENDING_PAYMENT, client_1.InvoiceStatus.PAID]).optional().default(client_1.InvoiceStatus.PENDING_PAYMENT),
    paymentMethod: zod_1.z.enum(['CASH', 'MTN_MOMO', 'ORANGE_MONEY']).optional(),
    payments: zod_1.z
        .array(zod_1.z.object({
        amount: zod_1.z.number().nonnegative('Payment amount cannot be negative'),
        paymentMethod: zod_1.z.enum(['CASH', 'MTN_MOMO', 'ORANGE_MONEY']),
        notes: zod_1.z.string().optional().nullable(),
    }))
        .optional(),
    retailProducts: zod_1.z
        .array(zod_1.z.object({
        retailProductId: zod_1.z.string().uuid('Invalid retailProductId UUID'),
        quantity: zod_1.z.number().int().positive('Quantity must be a positive integer'),
    }))
        .optional(),
    services: zod_1.z
        .array(zod_1.z.object({
        serviceId: zod_1.z.string().optional().nullable(),
        name: zod_1.z.string().optional().nullable(),
        service: zod_1.z.string().optional().nullable(),
        price: zod_1.z.number().nonnegative(),
        technicianId: zod_1.z.string().optional().nullable(),
        technician: zod_1.z.string().optional().nullable(),
        quantity: zod_1.z.number().int().positive().optional().default(1),
    }))
        .optional(),
})
    .refine((data) => Boolean(data.appointmentId ||
    (data.retailProducts && data.retailProducts.length > 0) ||
    (data.services && data.services.length > 0)), {
    message: 'Either appointmentId, retailProducts, or services must be provided',
})
    .refine((data) => !(data.manualDiscountType === 'PERCENTAGE' && (data.manualDiscountValue ?? 0) > 100), {
    message: 'Percentage discount cannot exceed 100%',
}));
exports.addInvoiceItemSchema = zod_1.z.object({
    itemType: zod_1.z.nativeEnum(client_1.InvoiceItemType).optional().default(client_1.InvoiceItemType.RETAIL_PRODUCT),
    retailProductId: zod_1.z.string().uuid().optional(),
    name: zod_1.z.string().optional(),
    price: zod_1.z.number().nonnegative().optional(),
    quantity: zod_1.z.number().int().positive('Quantity must be at least 1').default(1),
});
exports.updateInvoiceSchema = zod_1.z
    .object({
    discount: zod_1.z.number().nonnegative('Discount cannot be negative').optional(),
    loyaltyDiscount: zod_1.z.number().nonnegative('Loyalty discount cannot be negative').optional(),
    manualDiscountType: zod_1.z.enum(['PERCENTAGE', 'FIXED']).nullable().optional(),
    manualDiscountValue: zod_1.z.number().nonnegative('Manual discount value cannot be negative').optional(),
    manualDiscountAmount: zod_1.z.number().nonnegative('Manual discount amount cannot be negative').optional(),
    promoCode: zod_1.z.string().optional().nullable(),
    promoCodeId: zod_1.z.string().uuid().optional().nullable(),
    promoDiscount: zod_1.z.number().nonnegative().optional(),
    vipDiscount: zod_1.z.number().nonnegative().optional(),
    status: zod_1.z.enum([client_1.InvoiceStatus.DRAFT, client_1.InvoiceStatus.PENDING_PAYMENT, client_1.InvoiceStatus.PAID]).optional(),
    pointsRedeemed: zod_1.z.number().int().nonnegative().optional(),
    pointsEarned: zod_1.z.number().int().nonnegative().optional(),
})
    .refine((data) => !(data.manualDiscountType === 'PERCENTAGE' && (data.manualDiscountValue ?? 0) > 100), {
    message: 'Percentage discount cannot exceed 100%',
});
exports.invoiceQuerySchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(client_1.InvoiceStatus).optional(),
    date: zod_1.z.string().optional(),
    clientId: zod_1.z.string().optional(),
    search: zod_1.z.string().optional(),
    page: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]).optional(),
    limit: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]).optional(),
});
exports.cancelInvoiceSchema = zod_1.z.object({
    reason: zod_1.z
        .string()
        .trim()
        .min(3, 'Cancellation reason must be at least 3 characters')
        .max(1000, 'Cancellation reason cannot exceed 1000 characters'),
});
exports.createRefundSchema = zod_1.z.object({
    amount: zod_1.z.coerce
        .number()
        .positive('Refund amount must be greater than zero')
        .finite('Refund amount must be a valid number'),
    refundMethod: zod_1.z.nativeEnum(client_1.PaymentMethod).optional(),
    reason: zod_1.z
        .string()
        .trim()
        .min(3, 'Refund reason must be at least 3 characters')
        .max(1000, 'Refund reason cannot exceed 1000 characters'),
    notes: zod_1.z.string().trim().max(1000).optional().nullable(),
    status: zod_1.z.nativeEnum(client_1.RefundStatus).optional().default(client_1.RefundStatus.COMPLETED),
    failureReason: zod_1.z.string().trim().max(1000).optional().nullable(),
    cancelInvoice: zod_1.z.boolean().optional().default(false),
});
exports.updateRefundStatusSchema = zod_1.z.object({
    status: zod_1.z.enum(['COMPLETED', 'FAILED']),
    failureReason: zod_1.z.string().trim().max(1000).optional().nullable(),
    notes: zod_1.z.string().trim().max(1000).optional().nullable(),
    cancelInvoice: zod_1.z.boolean().optional().default(false),
});
exports.refundQuerySchema = zod_1.z.object({
    invoiceId: zod_1.z.string().uuid().optional(),
    status: zod_1.z.nativeEnum(client_1.RefundStatus).optional(),
    page: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]).optional(),
    limit: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]).optional(),
});
//# sourceMappingURL=invoices.validation.js.map