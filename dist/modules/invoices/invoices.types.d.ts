import { InvoiceStatus, InvoiceItemType, PaymentMethod, RefundStatus } from '@prisma/client';
export type ManualDiscountType = 'PERCENTAGE' | 'FIXED';
export interface CreateInvoiceInput {
    appointmentId?: string;
    clientId?: string;
    clientName?: string;
    clientPhone?: string | null;
    phone?: string | null;
    date?: string | Date;
    invoiceNumber?: string;
    discount?: number;
    loyaltyDiscount?: number;
    manualDiscountType?: ManualDiscountType | null;
    manualDiscountValue?: number;
    manualDiscountAmount?: number;
    pointsRedeemed?: number;
    pointsEarned?: number;
    promoCode?: string | null;
    promoCodeId?: string | null;
    promoDiscount?: number;
    vipDiscount?: number;
    status?: InvoiceStatus;
    paymentMethod?: PaymentMethod;
    payments?: {
        amount: number;
        paymentMethod: PaymentMethod;
        notes?: string;
    }[];
    retailProducts?: {
        retailProductId: string;
        quantity: number;
    }[];
    services?: {
        serviceId?: string | null;
        name?: string | null;
        service?: string | null;
        price: number;
        technicianId?: string | null;
        technician?: string | null;
        quantity?: number;
    }[];
}
export interface AddInvoiceItemInput {
    itemType: InvoiceItemType;
    retailProductId?: string;
    name?: string;
    price?: number;
    quantity: number;
}
export interface UpdateInvoiceInput {
    discount?: number;
    loyaltyDiscount?: number;
    manualDiscountType?: ManualDiscountType | null;
    manualDiscountValue?: number;
    manualDiscountAmount?: number;
    promoCode?: string | null;
    promoCodeId?: string | null;
    promoDiscount?: number;
    vipDiscount?: number;
    status?: InvoiceStatus;
    pointsRedeemed?: number;
    pointsEarned?: number;
}
export interface InvoiceQueryFilter {
    status?: InvoiceStatus;
    date?: string;
    clientId?: string;
    search?: string;
    page?: number | string;
    limit?: number | string;
}
export interface CancelInvoiceInput {
    reason: string;
}
export interface CreateRefundInput {
    amount: number;
    refundMethod?: PaymentMethod;
    reason: string;
    notes?: string | null;
    status?: RefundStatus;
    failureReason?: string | null;
    cancelInvoice?: boolean;
}
export interface UpdateRefundStatusInput {
    status: 'COMPLETED' | 'FAILED';
    failureReason?: string | null;
    notes?: string | null;
    cancelInvoice?: boolean;
}
export interface RefundQueryFilter {
    invoiceId?: string;
    status?: RefundStatus;
    page?: number | string;
    limit?: number | string;
}
export interface AuthContextUser {
    id: string;
    role: string;
}
//# sourceMappingURL=invoices.types.d.ts.map