import { z } from 'zod';
export declare const createInvoiceSchema: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
    appointmentId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    clientId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    clientName: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    clientPhone: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    phone: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    date: z.ZodNullable<z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodDate]>>>;
    invoiceNumber: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    discount: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    loyaltyDiscount: z.ZodOptional<z.ZodNumber>;
    manualDiscountType: z.ZodOptional<z.ZodNullable<z.ZodEnum<["PERCENTAGE", "FIXED"]>>>;
    manualDiscountValue: z.ZodOptional<z.ZodNumber>;
    manualDiscountAmount: z.ZodOptional<z.ZodNumber>;
    pointsRedeemed: z.ZodOptional<z.ZodNumber>;
    pointsEarned: z.ZodOptional<z.ZodNumber>;
    promoCode: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    promoCodeId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    promoDiscount: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    vipDiscount: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    status: z.ZodDefault<z.ZodOptional<z.ZodEnum<["DRAFT", "PENDING_PAYMENT", "PAID"]>>>;
    paymentMethod: z.ZodOptional<z.ZodEnum<["CASH", "MTN_MOMO", "ORANGE_MONEY"]>>;
    payments: z.ZodOptional<z.ZodArray<z.ZodObject<{
        amount: z.ZodNumber;
        paymentMethod: z.ZodEnum<["CASH", "MTN_MOMO", "ORANGE_MONEY"]>;
        notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        amount: number;
        paymentMethod: "CASH" | "MTN_MOMO" | "ORANGE_MONEY";
        notes?: string | null | undefined;
    }, {
        amount: number;
        paymentMethod: "CASH" | "MTN_MOMO" | "ORANGE_MONEY";
        notes?: string | null | undefined;
    }>, "many">>;
    retailProducts: z.ZodOptional<z.ZodArray<z.ZodObject<{
        retailProductId: z.ZodString;
        quantity: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        retailProductId: string;
        quantity: number;
    }, {
        retailProductId: string;
        quantity: number;
    }>, "many">>;
    services: z.ZodOptional<z.ZodArray<z.ZodObject<{
        serviceId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        name: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        service: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        price: z.ZodNumber;
        technicianId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        technician: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        quantity: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    }, "strip", z.ZodTypeAny, {
        price: number;
        quantity: number;
        service?: string | null | undefined;
        name?: string | null | undefined;
        serviceId?: string | null | undefined;
        technicianId?: string | null | undefined;
        technician?: string | null | undefined;
    }, {
        price: number;
        service?: string | null | undefined;
        name?: string | null | undefined;
        serviceId?: string | null | undefined;
        technicianId?: string | null | undefined;
        technician?: string | null | undefined;
        quantity?: number | undefined;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    status: "DRAFT" | "PENDING_PAYMENT" | "PAID";
    discount: number;
    promoDiscount: number;
    vipDiscount: number;
    promoCode?: string | null | undefined;
    phone?: string | null | undefined;
    date?: string | Date | null | undefined;
    clientName?: string | null | undefined;
    clientId?: string | null | undefined;
    appointmentId?: string | null | undefined;
    invoiceNumber?: string | null | undefined;
    clientPhone?: string | null | undefined;
    loyaltyDiscount?: number | undefined;
    manualDiscountType?: "PERCENTAGE" | "FIXED" | null | undefined;
    manualDiscountValue?: number | undefined;
    manualDiscountAmount?: number | undefined;
    pointsEarned?: number | undefined;
    pointsRedeemed?: number | undefined;
    promoCodeId?: string | null | undefined;
    payments?: {
        amount: number;
        paymentMethod: "CASH" | "MTN_MOMO" | "ORANGE_MONEY";
        notes?: string | null | undefined;
    }[] | undefined;
    paymentMethod?: "CASH" | "MTN_MOMO" | "ORANGE_MONEY" | undefined;
    services?: {
        price: number;
        quantity: number;
        service?: string | null | undefined;
        name?: string | null | undefined;
        serviceId?: string | null | undefined;
        technicianId?: string | null | undefined;
        technician?: string | null | undefined;
    }[] | undefined;
    retailProducts?: {
        retailProductId: string;
        quantity: number;
    }[] | undefined;
}, {
    promoCode?: string | null | undefined;
    phone?: string | null | undefined;
    status?: "DRAFT" | "PENDING_PAYMENT" | "PAID" | undefined;
    date?: string | Date | null | undefined;
    clientName?: string | null | undefined;
    clientId?: string | null | undefined;
    appointmentId?: string | null | undefined;
    invoiceNumber?: string | null | undefined;
    clientPhone?: string | null | undefined;
    discount?: number | undefined;
    loyaltyDiscount?: number | undefined;
    manualDiscountType?: "PERCENTAGE" | "FIXED" | null | undefined;
    manualDiscountValue?: number | undefined;
    manualDiscountAmount?: number | undefined;
    pointsEarned?: number | undefined;
    pointsRedeemed?: number | undefined;
    promoCodeId?: string | null | undefined;
    promoDiscount?: number | undefined;
    vipDiscount?: number | undefined;
    payments?: {
        amount: number;
        paymentMethod: "CASH" | "MTN_MOMO" | "ORANGE_MONEY";
        notes?: string | null | undefined;
    }[] | undefined;
    paymentMethod?: "CASH" | "MTN_MOMO" | "ORANGE_MONEY" | undefined;
    services?: {
        price: number;
        service?: string | null | undefined;
        name?: string | null | undefined;
        serviceId?: string | null | undefined;
        technicianId?: string | null | undefined;
        technician?: string | null | undefined;
        quantity?: number | undefined;
    }[] | undefined;
    retailProducts?: {
        retailProductId: string;
        quantity: number;
    }[] | undefined;
}>, {
    status: "DRAFT" | "PENDING_PAYMENT" | "PAID";
    discount: number;
    promoDiscount: number;
    vipDiscount: number;
    promoCode?: string | null | undefined;
    phone?: string | null | undefined;
    date?: string | Date | null | undefined;
    clientName?: string | null | undefined;
    clientId?: string | null | undefined;
    appointmentId?: string | null | undefined;
    invoiceNumber?: string | null | undefined;
    clientPhone?: string | null | undefined;
    loyaltyDiscount?: number | undefined;
    manualDiscountType?: "PERCENTAGE" | "FIXED" | null | undefined;
    manualDiscountValue?: number | undefined;
    manualDiscountAmount?: number | undefined;
    pointsEarned?: number | undefined;
    pointsRedeemed?: number | undefined;
    promoCodeId?: string | null | undefined;
    payments?: {
        amount: number;
        paymentMethod: "CASH" | "MTN_MOMO" | "ORANGE_MONEY";
        notes?: string | null | undefined;
    }[] | undefined;
    paymentMethod?: "CASH" | "MTN_MOMO" | "ORANGE_MONEY" | undefined;
    services?: {
        price: number;
        quantity: number;
        service?: string | null | undefined;
        name?: string | null | undefined;
        serviceId?: string | null | undefined;
        technicianId?: string | null | undefined;
        technician?: string | null | undefined;
    }[] | undefined;
    retailProducts?: {
        retailProductId: string;
        quantity: number;
    }[] | undefined;
}, {
    promoCode?: string | null | undefined;
    phone?: string | null | undefined;
    status?: "DRAFT" | "PENDING_PAYMENT" | "PAID" | undefined;
    date?: string | Date | null | undefined;
    clientName?: string | null | undefined;
    clientId?: string | null | undefined;
    appointmentId?: string | null | undefined;
    invoiceNumber?: string | null | undefined;
    clientPhone?: string | null | undefined;
    discount?: number | undefined;
    loyaltyDiscount?: number | undefined;
    manualDiscountType?: "PERCENTAGE" | "FIXED" | null | undefined;
    manualDiscountValue?: number | undefined;
    manualDiscountAmount?: number | undefined;
    pointsEarned?: number | undefined;
    pointsRedeemed?: number | undefined;
    promoCodeId?: string | null | undefined;
    promoDiscount?: number | undefined;
    vipDiscount?: number | undefined;
    payments?: {
        amount: number;
        paymentMethod: "CASH" | "MTN_MOMO" | "ORANGE_MONEY";
        notes?: string | null | undefined;
    }[] | undefined;
    paymentMethod?: "CASH" | "MTN_MOMO" | "ORANGE_MONEY" | undefined;
    services?: {
        price: number;
        service?: string | null | undefined;
        name?: string | null | undefined;
        serviceId?: string | null | undefined;
        technicianId?: string | null | undefined;
        technician?: string | null | undefined;
        quantity?: number | undefined;
    }[] | undefined;
    retailProducts?: {
        retailProductId: string;
        quantity: number;
    }[] | undefined;
}>, {
    status: "DRAFT" | "PENDING_PAYMENT" | "PAID";
    discount: number;
    promoDiscount: number;
    vipDiscount: number;
    promoCode?: string | null | undefined;
    phone?: string | null | undefined;
    date?: string | Date | null | undefined;
    clientName?: string | null | undefined;
    clientId?: string | null | undefined;
    appointmentId?: string | null | undefined;
    invoiceNumber?: string | null | undefined;
    clientPhone?: string | null | undefined;
    loyaltyDiscount?: number | undefined;
    manualDiscountType?: "PERCENTAGE" | "FIXED" | null | undefined;
    manualDiscountValue?: number | undefined;
    manualDiscountAmount?: number | undefined;
    pointsEarned?: number | undefined;
    pointsRedeemed?: number | undefined;
    promoCodeId?: string | null | undefined;
    payments?: {
        amount: number;
        paymentMethod: "CASH" | "MTN_MOMO" | "ORANGE_MONEY";
        notes?: string | null | undefined;
    }[] | undefined;
    paymentMethod?: "CASH" | "MTN_MOMO" | "ORANGE_MONEY" | undefined;
    services?: {
        price: number;
        quantity: number;
        service?: string | null | undefined;
        name?: string | null | undefined;
        serviceId?: string | null | undefined;
        technicianId?: string | null | undefined;
        technician?: string | null | undefined;
    }[] | undefined;
    retailProducts?: {
        retailProductId: string;
        quantity: number;
    }[] | undefined;
}, {
    promoCode?: string | null | undefined;
    phone?: string | null | undefined;
    status?: "DRAFT" | "PENDING_PAYMENT" | "PAID" | undefined;
    date?: string | Date | null | undefined;
    clientName?: string | null | undefined;
    clientId?: string | null | undefined;
    appointmentId?: string | null | undefined;
    invoiceNumber?: string | null | undefined;
    clientPhone?: string | null | undefined;
    discount?: number | undefined;
    loyaltyDiscount?: number | undefined;
    manualDiscountType?: "PERCENTAGE" | "FIXED" | null | undefined;
    manualDiscountValue?: number | undefined;
    manualDiscountAmount?: number | undefined;
    pointsEarned?: number | undefined;
    pointsRedeemed?: number | undefined;
    promoCodeId?: string | null | undefined;
    promoDiscount?: number | undefined;
    vipDiscount?: number | undefined;
    payments?: {
        amount: number;
        paymentMethod: "CASH" | "MTN_MOMO" | "ORANGE_MONEY";
        notes?: string | null | undefined;
    }[] | undefined;
    paymentMethod?: "CASH" | "MTN_MOMO" | "ORANGE_MONEY" | undefined;
    services?: {
        price: number;
        service?: string | null | undefined;
        name?: string | null | undefined;
        serviceId?: string | null | undefined;
        technicianId?: string | null | undefined;
        technician?: string | null | undefined;
        quantity?: number | undefined;
    }[] | undefined;
    retailProducts?: {
        retailProductId: string;
        quantity: number;
    }[] | undefined;
}>, {
    status: "DRAFT" | "PENDING_PAYMENT" | "PAID";
    discount: number;
    promoDiscount: number;
    vipDiscount: number;
    promoCode?: string | null | undefined;
    phone?: string | null | undefined;
    date?: string | Date | null | undefined;
    clientName?: string | null | undefined;
    clientId?: string | null | undefined;
    appointmentId?: string | null | undefined;
    invoiceNumber?: string | null | undefined;
    clientPhone?: string | null | undefined;
    loyaltyDiscount?: number | undefined;
    manualDiscountType?: "PERCENTAGE" | "FIXED" | null | undefined;
    manualDiscountValue?: number | undefined;
    manualDiscountAmount?: number | undefined;
    pointsEarned?: number | undefined;
    pointsRedeemed?: number | undefined;
    promoCodeId?: string | null | undefined;
    payments?: {
        amount: number;
        paymentMethod: "CASH" | "MTN_MOMO" | "ORANGE_MONEY";
        notes?: string | null | undefined;
    }[] | undefined;
    paymentMethod?: "CASH" | "MTN_MOMO" | "ORANGE_MONEY" | undefined;
    services?: {
        price: number;
        quantity: number;
        service?: string | null | undefined;
        name?: string | null | undefined;
        serviceId?: string | null | undefined;
        technicianId?: string | null | undefined;
        technician?: string | null | undefined;
    }[] | undefined;
    retailProducts?: {
        retailProductId: string;
        quantity: number;
    }[] | undefined;
}, unknown>;
export declare const addInvoiceItemSchema: z.ZodObject<{
    itemType: z.ZodDefault<z.ZodOptional<z.ZodNativeEnum<{
        SERVICE: "SERVICE";
        RETAIL_PRODUCT: "RETAIL_PRODUCT";
    }>>>;
    retailProductId: z.ZodOptional<z.ZodString>;
    name: z.ZodOptional<z.ZodString>;
    price: z.ZodOptional<z.ZodNumber>;
    quantity: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    itemType: "SERVICE" | "RETAIL_PRODUCT";
    quantity: number;
    name?: string | undefined;
    price?: number | undefined;
    retailProductId?: string | undefined;
}, {
    name?: string | undefined;
    price?: number | undefined;
    retailProductId?: string | undefined;
    itemType?: "SERVICE" | "RETAIL_PRODUCT" | undefined;
    quantity?: number | undefined;
}>;
export declare const updateInvoiceSchema: z.ZodEffects<z.ZodObject<{
    discount: z.ZodOptional<z.ZodNumber>;
    loyaltyDiscount: z.ZodOptional<z.ZodNumber>;
    manualDiscountType: z.ZodOptional<z.ZodNullable<z.ZodEnum<["PERCENTAGE", "FIXED"]>>>;
    manualDiscountValue: z.ZodOptional<z.ZodNumber>;
    manualDiscountAmount: z.ZodOptional<z.ZodNumber>;
    promoCode: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    promoCodeId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    promoDiscount: z.ZodOptional<z.ZodNumber>;
    vipDiscount: z.ZodOptional<z.ZodNumber>;
    status: z.ZodOptional<z.ZodEnum<["DRAFT", "PENDING_PAYMENT", "PAID"]>>;
    pointsRedeemed: z.ZodOptional<z.ZodNumber>;
    pointsEarned: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    promoCode?: string | null | undefined;
    status?: "DRAFT" | "PENDING_PAYMENT" | "PAID" | undefined;
    discount?: number | undefined;
    loyaltyDiscount?: number | undefined;
    manualDiscountType?: "PERCENTAGE" | "FIXED" | null | undefined;
    manualDiscountValue?: number | undefined;
    manualDiscountAmount?: number | undefined;
    pointsEarned?: number | undefined;
    pointsRedeemed?: number | undefined;
    promoCodeId?: string | null | undefined;
    promoDiscount?: number | undefined;
    vipDiscount?: number | undefined;
}, {
    promoCode?: string | null | undefined;
    status?: "DRAFT" | "PENDING_PAYMENT" | "PAID" | undefined;
    discount?: number | undefined;
    loyaltyDiscount?: number | undefined;
    manualDiscountType?: "PERCENTAGE" | "FIXED" | null | undefined;
    manualDiscountValue?: number | undefined;
    manualDiscountAmount?: number | undefined;
    pointsEarned?: number | undefined;
    pointsRedeemed?: number | undefined;
    promoCodeId?: string | null | undefined;
    promoDiscount?: number | undefined;
    vipDiscount?: number | undefined;
}>, {
    promoCode?: string | null | undefined;
    status?: "DRAFT" | "PENDING_PAYMENT" | "PAID" | undefined;
    discount?: number | undefined;
    loyaltyDiscount?: number | undefined;
    manualDiscountType?: "PERCENTAGE" | "FIXED" | null | undefined;
    manualDiscountValue?: number | undefined;
    manualDiscountAmount?: number | undefined;
    pointsEarned?: number | undefined;
    pointsRedeemed?: number | undefined;
    promoCodeId?: string | null | undefined;
    promoDiscount?: number | undefined;
    vipDiscount?: number | undefined;
}, {
    promoCode?: string | null | undefined;
    status?: "DRAFT" | "PENDING_PAYMENT" | "PAID" | undefined;
    discount?: number | undefined;
    loyaltyDiscount?: number | undefined;
    manualDiscountType?: "PERCENTAGE" | "FIXED" | null | undefined;
    manualDiscountValue?: number | undefined;
    manualDiscountAmount?: number | undefined;
    pointsEarned?: number | undefined;
    pointsRedeemed?: number | undefined;
    promoCodeId?: string | null | undefined;
    promoDiscount?: number | undefined;
    vipDiscount?: number | undefined;
}>;
export declare const invoiceQuerySchema: z.ZodObject<{
    status: z.ZodOptional<z.ZodNativeEnum<{
        DRAFT: "DRAFT";
        PENDING_PAYMENT: "PENDING_PAYMENT";
        PAID: "PAID";
        CANCELLED: "CANCELLED";
        PARTIALLY_REFUNDED: "PARTIALLY_REFUNDED";
        REFUNDED: "REFUNDED";
    }>>;
    date: z.ZodOptional<z.ZodString>;
    clientId: z.ZodOptional<z.ZodString>;
    search: z.ZodOptional<z.ZodString>;
    page: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodNumber]>>;
    limit: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodNumber]>>;
}, "strip", z.ZodTypeAny, {
    limit?: string | number | undefined;
    search?: string | undefined;
    status?: "CANCELLED" | "DRAFT" | "PENDING_PAYMENT" | "PAID" | "PARTIALLY_REFUNDED" | "REFUNDED" | undefined;
    date?: string | undefined;
    page?: string | number | undefined;
    clientId?: string | undefined;
}, {
    limit?: string | number | undefined;
    search?: string | undefined;
    status?: "CANCELLED" | "DRAFT" | "PENDING_PAYMENT" | "PAID" | "PARTIALLY_REFUNDED" | "REFUNDED" | undefined;
    date?: string | undefined;
    page?: string | number | undefined;
    clientId?: string | undefined;
}>;
export declare const cancelInvoiceSchema: z.ZodObject<{
    reason: z.ZodString;
}, "strip", z.ZodTypeAny, {
    reason: string;
}, {
    reason: string;
}>;
export declare const createRefundSchema: z.ZodObject<{
    amount: z.ZodNumber;
    refundMethod: z.ZodOptional<z.ZodNativeEnum<{
        CASH: "CASH";
        MTN_MOMO: "MTN_MOMO";
        ORANGE_MONEY: "ORANGE_MONEY";
    }>>;
    reason: z.ZodString;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    status: z.ZodDefault<z.ZodOptional<z.ZodNativeEnum<{
        PENDING: "PENDING";
        COMPLETED: "COMPLETED";
        FAILED: "FAILED";
    }>>>;
    failureReason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    cancelInvoice: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    status: "PENDING" | "FAILED" | "COMPLETED";
    reason: string;
    amount: number;
    cancelInvoice: boolean;
    failureReason?: string | null | undefined;
    notes?: string | null | undefined;
    refundMethod?: "CASH" | "MTN_MOMO" | "ORANGE_MONEY" | undefined;
}, {
    reason: string;
    amount: number;
    status?: "PENDING" | "FAILED" | "COMPLETED" | undefined;
    failureReason?: string | null | undefined;
    notes?: string | null | undefined;
    refundMethod?: "CASH" | "MTN_MOMO" | "ORANGE_MONEY" | undefined;
    cancelInvoice?: boolean | undefined;
}>;
export declare const updateRefundStatusSchema: z.ZodObject<{
    status: z.ZodEnum<["COMPLETED", "FAILED"]>;
    failureReason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    cancelInvoice: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    status: "FAILED" | "COMPLETED";
    cancelInvoice: boolean;
    failureReason?: string | null | undefined;
    notes?: string | null | undefined;
}, {
    status: "FAILED" | "COMPLETED";
    failureReason?: string | null | undefined;
    notes?: string | null | undefined;
    cancelInvoice?: boolean | undefined;
}>;
export declare const refundQuerySchema: z.ZodObject<{
    invoiceId: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodNativeEnum<{
        PENDING: "PENDING";
        COMPLETED: "COMPLETED";
        FAILED: "FAILED";
    }>>;
    page: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodNumber]>>;
    limit: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodNumber]>>;
}, "strip", z.ZodTypeAny, {
    limit?: string | number | undefined;
    status?: "PENDING" | "FAILED" | "COMPLETED" | undefined;
    page?: string | number | undefined;
    invoiceId?: string | undefined;
}, {
    limit?: string | number | undefined;
    status?: "PENDING" | "FAILED" | "COMPLETED" | undefined;
    page?: string | number | undefined;
    invoiceId?: string | undefined;
}>;
//# sourceMappingURL=invoices.validation.d.ts.map