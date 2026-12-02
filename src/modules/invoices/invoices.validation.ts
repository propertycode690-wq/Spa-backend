import { z } from 'zod';
import { InvoiceStatus, InvoiceItemType, PaymentMethod, RefundStatus } from '@prisma/client';

export const createInvoiceSchema = z.preprocess(
  (val: any) => {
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
  },
  z
    .object({
      appointmentId: z.string().uuid('Invalid appointmentId UUID').optional().nullable(),
      clientId: z.string().uuid('Invalid clientId UUID').optional().nullable(),
      clientName: z.string().optional().nullable(),
      clientPhone: z.string().optional().nullable(),
      phone: z.string().optional().nullable(),
      date: z.union([z.string(), z.date()]).optional().nullable(),
      invoiceNumber: z.string().optional().nullable(),
      discount: z.number().nonnegative('Discount cannot be negative').optional().default(0),
      loyaltyDiscount: z.number().nonnegative('Loyalty discount cannot be negative').optional(),
      manualDiscountType: z.enum(['PERCENTAGE', 'FIXED']).nullable().optional(),
      manualDiscountValue: z.number().nonnegative('Manual discount value cannot be negative').optional(),
      manualDiscountAmount: z.number().nonnegative('Manual discount amount cannot be negative').optional(),
      pointsRedeemed: z.number().int().nonnegative().optional(),
      pointsEarned: z.number().int().nonnegative().optional(),
      promoCode: z.string().optional().nullable(),
      promoCodeId: z.string().uuid().optional().nullable(),
      promoDiscount: z.number().nonnegative().optional().default(0),
      vipDiscount: z.number().nonnegative().optional().default(0),
      status: z.enum([InvoiceStatus.DRAFT, InvoiceStatus.PENDING_PAYMENT, InvoiceStatus.PAID]).optional().default(InvoiceStatus.PENDING_PAYMENT),
      paymentMethod: z.enum(['CASH', 'MTN_MOMO', 'ORANGE_MONEY']).optional(),
      payments: z
        .array(
          z.object({
            amount: z.number().nonnegative('Payment amount cannot be negative'),
            paymentMethod: z.enum(['CASH', 'MTN_MOMO', 'ORANGE_MONEY']),
            notes: z.string().optional().nullable(),
          })
        )
        .optional(),
      retailProducts: z
        .array(
          z.object({
            retailProductId: z.string().uuid('Invalid retailProductId UUID'),
            quantity: z.number().int().positive('Quantity must be a positive integer'),
          })
        )
        .optional(),
      services: z
        .array(
          z.object({
            serviceId: z.string().optional().nullable(),
            name: z.string().optional().nullable(),
            service: z.string().optional().nullable(),
            price: z.number().nonnegative(),
            technicianId: z.string().optional().nullable(),
            technician: z.string().optional().nullable(),
            quantity: z.number().int().positive().optional().default(1),
          })
        )
        .optional(),
    })
    .refine(
      (data) =>
        Boolean(
          data.appointmentId ||
            (data.retailProducts && data.retailProducts.length > 0) ||
            (data.services && data.services.length > 0)
        ),
      {
        message: 'Either appointmentId, retailProducts, or services must be provided',
      }
    )
    .refine(
      (data) =>
        !(data.manualDiscountType === 'PERCENTAGE' && (data.manualDiscountValue ?? 0) > 100),
      {
        message: 'Percentage discount cannot exceed 100%',
      }
    )
);

export const addInvoiceItemSchema = z.object({
  itemType: z.nativeEnum(InvoiceItemType).optional().default(InvoiceItemType.RETAIL_PRODUCT),
  retailProductId: z.string().uuid().optional(),
  name: z.string().optional(),
  price: z.number().nonnegative().optional(),
  quantity: z.number().int().positive('Quantity must be at least 1').default(1),
});

export const updateInvoiceSchema = z
  .object({
    discount: z.number().nonnegative('Discount cannot be negative').optional(),
    loyaltyDiscount: z.number().nonnegative('Loyalty discount cannot be negative').optional(),
    manualDiscountType: z.enum(['PERCENTAGE', 'FIXED']).nullable().optional(),
    manualDiscountValue: z.number().nonnegative('Manual discount value cannot be negative').optional(),
    manualDiscountAmount: z.number().nonnegative('Manual discount amount cannot be negative').optional(),
    promoCode: z.string().optional().nullable(),
    promoCodeId: z.string().uuid().optional().nullable(),
    promoDiscount: z.number().nonnegative().optional(),
    vipDiscount: z.number().nonnegative().optional(),
    status: z.enum([InvoiceStatus.DRAFT, InvoiceStatus.PENDING_PAYMENT, InvoiceStatus.PAID]).optional(),
    pointsRedeemed: z.number().int().nonnegative().optional(),
    pointsEarned: z.number().int().nonnegative().optional(),
  })
  .refine(
    (data) =>
      !(data.manualDiscountType === 'PERCENTAGE' && (data.manualDiscountValue ?? 0) > 100),
    {
      message: 'Percentage discount cannot exceed 100%',
    }
  );

export const invoiceQuerySchema = z.object({
  status: z.nativeEnum(InvoiceStatus).optional(),
  date: z.string().optional(),
  clientId: z.string().optional(),
  search: z.string().optional(),
  page: z.union([z.string(), z.number()]).optional(),
  limit: z.union([z.string(), z.number()]).optional(),
});

export const cancelInvoiceSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, 'Cancellation reason must be at least 3 characters')
    .max(1000, 'Cancellation reason cannot exceed 1000 characters'),
});

export const createRefundSchema = z.object({
  amount: z.coerce
    .number()
    .positive('Refund amount must be greater than zero')
    .finite('Refund amount must be a valid number'),
  refundMethod: z.nativeEnum(PaymentMethod).optional(),
  reason: z
    .string()
    .trim()
    .min(3, 'Refund reason must be at least 3 characters')
    .max(1000, 'Refund reason cannot exceed 1000 characters'),
  notes: z.string().trim().max(1000).optional().nullable(),
  status: z.nativeEnum(RefundStatus).optional().default(RefundStatus.COMPLETED),
  failureReason: z.string().trim().max(1000).optional().nullable(),
  cancelInvoice: z.boolean().optional().default(false),
});

export const updateRefundStatusSchema = z.object({
  status: z.enum(['COMPLETED', 'FAILED']),
  failureReason: z.string().trim().max(1000).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  cancelInvoice: z.boolean().optional().default(false),
});

export const refundQuerySchema = z.object({
  invoiceId: z.string().uuid().optional(),
  status: z.nativeEnum(RefundStatus).optional(),
  page: z.union([z.string(), z.number()]).optional(),
  limit: z.union([z.string(), z.number()]).optional(),
});
