import { Prisma } from '@prisma/client';
import { CreateInvoiceInput, AddInvoiceItemInput, UpdateInvoiceInput, InvoiceQueryFilter, CancelInvoiceInput, CreateRefundInput, UpdateRefundStatusInput, RefundQueryFilter, AuthContextUser, ManualDiscountType } from './invoices.types';
export interface ComputedInvoiceDiscounts {
    loyaltyDiscount: number;
    promoDiscount: number;
    vipDiscount: number;
    manualDiscountType: ManualDiscountType | null;
    manualDiscountValue: number;
    manualDiscountAmount: number;
    discount: number;
    total: number;
}
export declare function calculateInvoiceDiscounts(subtotal: number, input: {
    discount?: number;
    loyaltyDiscount?: number;
    promoDiscount?: number;
    vipDiscount?: number;
    manualDiscountType?: ManualDiscountType | null;
    manualDiscountValue?: number;
    manualDiscountAmount?: number;
}): ComputedInvoiceDiscounts;
export declare class InvoicesService {
    createInvoice(data: CreateInvoiceInput, authUser: AuthContextUser): Promise<{
        paymentMethod: string;
        paymentStatus: string;
        cancelledByName: string | null;
        refundedAmount: number;
        pendingRefundAmount: number;
        remainingRefundableAmount: number;
        netPaidAmount: number;
        refunds: {
            amount: number;
            processedByName: string | null;
            processedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.RefundStatus;
            reason: string;
            failureReason: string | null;
            invoiceId: string;
            notes: string | null;
            reference: string;
            refundMethod: import(".prisma/client").$Enums.PaymentMethod;
            refundType: import(".prisma/client").$Enums.RefundType;
            processedById: string;
            refundedAt: Date | null;
        }[];
        client: {
            loyaltyPoints: number;
            id: string;
            phone: string;
            name: string;
            whatsapp: string | null;
            quartier: string | null;
            loyalty: {
                balance: number;
            } | null;
        } | null;
        clientName: string;
        clientPhone: string | null;
        phone: string | null;
        notes: string | null;
        paidAmount: number;
        remainingAmount: number;
        appointment: {
            id: string;
            status: import(".prisma/client").$Enums.AppointmentStatus;
            mainTechnicianId: string;
            appointmentDate: Date;
            appointmentTime: string;
            serviceSummary: string | null;
            notes: string | null;
            mainTechnician: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
            };
        } | null;
        cancelledBy: {
            staffProfile: {
                name: string;
            } | null;
            id: string;
            email: string;
        } | null;
        items: ({
            retailProduct: {
                id: string;
                name: string;
                category: import(".prisma/client").$Enums.RetailCategory;
                quantity: number;
            } | null;
            technician: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            invoiceId: string;
            price: Prisma.Decimal;
            serviceId: string | null;
            technicianId: string | null;
            appointmentServiceId: string | null;
            retailProductId: string | null;
            itemType: import(".prisma/client").$Enums.InvoiceItemType;
            productName: string | null;
            quantity: number;
        })[];
        payments: ({
            receivedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.PaymentStatus;
            invoiceId: string;
            notes: string | null;
            paidAt: Date;
            amount: Prisma.Decimal;
            paymentMethod: import(".prisma/client").$Enums.PaymentMethod;
            receivedById: string;
        })[];
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.InvoiceStatus;
        date: Date;
        clientId: string | null;
        appointmentId: string | null;
        invoiceNumber: string;
        subtotal: Prisma.Decimal;
        discount: Prisma.Decimal;
        loyaltyDiscount: Prisma.Decimal;
        manualDiscountType: string | null;
        manualDiscountValue: Prisma.Decimal;
        manualDiscountAmount: Prisma.Decimal;
        total: Prisma.Decimal;
        pointsEarned: number;
        pointsRedeemed: number;
        promoCodeId: string | null;
        promoDiscount: Prisma.Decimal;
        vipDiscount: Prisma.Decimal;
        cancelledAt: Date | null;
        cancelledById: string | null;
        cancellationReason: string | null;
    }>;
    addInvoiceItem(invoiceId: string, data: AddInvoiceItemInput, authUser: AuthContextUser): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        invoiceId: string;
        price: Prisma.Decimal;
        serviceId: string | null;
        technicianId: string | null;
        appointmentServiceId: string | null;
        retailProductId: string | null;
        itemType: import(".prisma/client").$Enums.InvoiceItemType;
        productName: string | null;
        quantity: number;
    }>;
    private hasSyncedMissing;
    /**
     * Ensures that un-synced walk-in invoices (such as INV-1792782025864 created directly on reception client)
     * are safely back-filled and persisted into the MySQL database.
     */
    ensureMissingWalkInInvoices(): Promise<void>;
    getInvoices(query: InvoiceQueryFilter, authUser?: AuthContextUser): Promise<{
        invoices: {
            paymentMethod: string;
            paymentStatus: string;
            cancelledByName: string | null;
            refundedAmount: number;
            pendingRefundAmount: number;
            remainingRefundableAmount: number;
            netPaidAmount: number;
            refunds: {
                amount: number;
                processedByName: string | null;
                processedBy: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                    email: string;
                };
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.RefundStatus;
                reason: string;
                failureReason: string | null;
                invoiceId: string;
                notes: string | null;
                reference: string;
                refundMethod: import(".prisma/client").$Enums.PaymentMethod;
                refundType: import(".prisma/client").$Enums.RefundType;
                processedById: string;
                refundedAt: Date | null;
            }[];
            client: {
                loyaltyPoints: number;
                id: string;
                phone: string;
                name: string;
                whatsapp: string | null;
                quartier: string | null;
                loyalty: {
                    balance: number;
                } | null;
            } | null;
            clientName: string;
            clientPhone: string | null;
            phone: string | null;
            notes: string | null;
            paidAmount: number;
            remainingAmount: number;
            appointment: {
                id: string;
                mainTechnicianId: string;
                appointmentDate: Date;
                appointmentTime: string;
                serviceSummary: string | null;
                notes: string | null;
                mainTechnician: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                };
            } | null;
            cancelledBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            } | null;
            items: ({
                retailProduct: {
                    id: string;
                    name: string;
                    category: import(".prisma/client").$Enums.RetailCategory;
                    quantity: number;
                } | null;
                technician: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                    email: string;
                } | null;
            } & {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                invoiceId: string;
                price: Prisma.Decimal;
                serviceId: string | null;
                technicianId: string | null;
                appointmentServiceId: string | null;
                retailProductId: string | null;
                itemType: import(".prisma/client").$Enums.InvoiceItemType;
                productName: string | null;
                quantity: number;
            })[];
            payments: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.PaymentStatus;
                invoiceId: string;
                notes: string | null;
                paidAt: Date;
                amount: Prisma.Decimal;
                paymentMethod: import(".prisma/client").$Enums.PaymentMethod;
                receivedById: string;
            }[];
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.InvoiceStatus;
            date: Date;
            clientId: string | null;
            appointmentId: string | null;
            invoiceNumber: string;
            subtotal: Prisma.Decimal;
            discount: Prisma.Decimal;
            loyaltyDiscount: Prisma.Decimal;
            manualDiscountType: string | null;
            manualDiscountValue: Prisma.Decimal;
            manualDiscountAmount: Prisma.Decimal;
            total: Prisma.Decimal;
            pointsEarned: number;
            pointsRedeemed: number;
            promoCodeId: string | null;
            promoDiscount: Prisma.Decimal;
            vipDiscount: Prisma.Decimal;
            cancelledAt: Date | null;
            cancelledById: string | null;
            cancellationReason: string | null;
        }[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    getPendingInvoices(authUser?: AuthContextUser): Promise<{
        invoices: {
            paymentMethod: string;
            paymentStatus: string;
            cancelledByName: string | null;
            refundedAmount: number;
            pendingRefundAmount: number;
            remainingRefundableAmount: number;
            netPaidAmount: number;
            refunds: {
                amount: number;
                processedByName: string | null;
                processedBy: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                    email: string;
                };
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.RefundStatus;
                reason: string;
                failureReason: string | null;
                invoiceId: string;
                notes: string | null;
                reference: string;
                refundMethod: import(".prisma/client").$Enums.PaymentMethod;
                refundType: import(".prisma/client").$Enums.RefundType;
                processedById: string;
                refundedAt: Date | null;
            }[];
            client: {
                loyaltyPoints: number;
                id: string;
                phone: string;
                name: string;
                whatsapp: string | null;
                quartier: string | null;
                loyalty: {
                    balance: number;
                } | null;
            } | null;
            clientName: string;
            clientPhone: string | null;
            phone: string | null;
            notes: string | null;
            paidAmount: number;
            remainingAmount: number;
            appointment: {
                id: string;
                mainTechnicianId: string;
                appointmentDate: Date;
                appointmentTime: string;
                serviceSummary: string | null;
                notes: string | null;
                mainTechnician: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                };
            } | null;
            cancelledBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            } | null;
            items: ({
                retailProduct: {
                    id: string;
                    name: string;
                    category: import(".prisma/client").$Enums.RetailCategory;
                    quantity: number;
                } | null;
                technician: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                    email: string;
                } | null;
            } & {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                invoiceId: string;
                price: Prisma.Decimal;
                serviceId: string | null;
                technicianId: string | null;
                appointmentServiceId: string | null;
                retailProductId: string | null;
                itemType: import(".prisma/client").$Enums.InvoiceItemType;
                productName: string | null;
                quantity: number;
            })[];
            payments: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.PaymentStatus;
                invoiceId: string;
                notes: string | null;
                paidAt: Date;
                amount: Prisma.Decimal;
                paymentMethod: import(".prisma/client").$Enums.PaymentMethod;
                receivedById: string;
            }[];
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.InvoiceStatus;
            date: Date;
            clientId: string | null;
            appointmentId: string | null;
            invoiceNumber: string;
            subtotal: Prisma.Decimal;
            discount: Prisma.Decimal;
            loyaltyDiscount: Prisma.Decimal;
            manualDiscountType: string | null;
            manualDiscountValue: Prisma.Decimal;
            manualDiscountAmount: Prisma.Decimal;
            total: Prisma.Decimal;
            pointsEarned: number;
            pointsRedeemed: number;
            promoCodeId: string | null;
            promoDiscount: Prisma.Decimal;
            vipDiscount: Prisma.Decimal;
            cancelledAt: Date | null;
            cancelledById: string | null;
            cancellationReason: string | null;
        }[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    getInvoiceById(id: string, authUser?: AuthContextUser): Promise<{
        paymentMethod: string;
        paymentStatus: string;
        cancelledByName: string | null;
        refundedAmount: number;
        pendingRefundAmount: number;
        remainingRefundableAmount: number;
        netPaidAmount: number;
        refunds: {
            amount: number;
            processedByName: string | null;
            processedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.RefundStatus;
            reason: string;
            failureReason: string | null;
            invoiceId: string;
            notes: string | null;
            reference: string;
            refundMethod: import(".prisma/client").$Enums.PaymentMethod;
            refundType: import(".prisma/client").$Enums.RefundType;
            processedById: string;
            refundedAt: Date | null;
        }[];
        client: {
            loyaltyPoints: number;
            id: string;
            phone: string;
            name: string;
            whatsapp: string | null;
            quartier: string | null;
            loyalty: {
                balance: number;
            } | null;
        } | null;
        clientName: string;
        clientPhone: string | null;
        phone: string | null;
        notes: string | null;
        paidAmount: number;
        remainingAmount: number;
        appointment: {
            id: string;
            status: import(".prisma/client").$Enums.AppointmentStatus;
            mainTechnicianId: string;
            appointmentDate: Date;
            appointmentTime: string;
            serviceSummary: string | null;
            notes: string | null;
            mainTechnician: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
            };
        } | null;
        cancelledBy: {
            staffProfile: {
                name: string;
            } | null;
            id: string;
            email: string;
        } | null;
        items: ({
            retailProduct: {
                id: string;
                name: string;
                category: import(".prisma/client").$Enums.RetailCategory;
                quantity: number;
            } | null;
            technician: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            invoiceId: string;
            price: Prisma.Decimal;
            serviceId: string | null;
            technicianId: string | null;
            appointmentServiceId: string | null;
            retailProductId: string | null;
            itemType: import(".prisma/client").$Enums.InvoiceItemType;
            productName: string | null;
            quantity: number;
        })[];
        payments: ({
            receivedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.PaymentStatus;
            invoiceId: string;
            notes: string | null;
            paidAt: Date;
            amount: Prisma.Decimal;
            paymentMethod: import(".prisma/client").$Enums.PaymentMethod;
            receivedById: string;
        })[];
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.InvoiceStatus;
        date: Date;
        clientId: string | null;
        appointmentId: string | null;
        invoiceNumber: string;
        subtotal: Prisma.Decimal;
        discount: Prisma.Decimal;
        loyaltyDiscount: Prisma.Decimal;
        manualDiscountType: string | null;
        manualDiscountValue: Prisma.Decimal;
        manualDiscountAmount: Prisma.Decimal;
        total: Prisma.Decimal;
        pointsEarned: number;
        pointsRedeemed: number;
        promoCodeId: string | null;
        promoDiscount: Prisma.Decimal;
        vipDiscount: Prisma.Decimal;
        cancelledAt: Date | null;
        cancelledById: string | null;
        cancellationReason: string | null;
    }>;
    updateInvoice(id: string, data: UpdateInvoiceInput, authUser: AuthContextUser): Promise<{
        paymentMethod: string;
        paymentStatus: string;
        cancelledByName: string | null;
        refundedAmount: number;
        pendingRefundAmount: number;
        remainingRefundableAmount: number;
        netPaidAmount: number;
        refunds: {
            amount: number;
            processedByName: string | null;
            processedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.RefundStatus;
            reason: string;
            failureReason: string | null;
            invoiceId: string;
            notes: string | null;
            reference: string;
            refundMethod: import(".prisma/client").$Enums.PaymentMethod;
            refundType: import(".prisma/client").$Enums.RefundType;
            processedById: string;
            refundedAt: Date | null;
        }[];
        client: {
            loyaltyPoints: number;
            id: string;
            phone: string;
            name: string;
            whatsapp: string | null;
            quartier: string | null;
            loyalty: {
                balance: number;
            } | null;
        } | null;
        clientName: string;
        clientPhone: string | null;
        phone: string | null;
        notes: string | null;
        paidAmount: number;
        remainingAmount: number;
        appointment: {
            id: string;
            status: import(".prisma/client").$Enums.AppointmentStatus;
            mainTechnicianId: string;
            appointmentDate: Date;
            appointmentTime: string;
            serviceSummary: string | null;
            notes: string | null;
            mainTechnician: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
            };
        } | null;
        cancelledBy: {
            staffProfile: {
                name: string;
            } | null;
            id: string;
            email: string;
        } | null;
        items: ({
            retailProduct: {
                id: string;
                name: string;
                category: import(".prisma/client").$Enums.RetailCategory;
                quantity: number;
            } | null;
            technician: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            invoiceId: string;
            price: Prisma.Decimal;
            serviceId: string | null;
            technicianId: string | null;
            appointmentServiceId: string | null;
            retailProductId: string | null;
            itemType: import(".prisma/client").$Enums.InvoiceItemType;
            productName: string | null;
            quantity: number;
        })[];
        payments: ({
            receivedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.PaymentStatus;
            invoiceId: string;
            notes: string | null;
            paidAt: Date;
            amount: Prisma.Decimal;
            paymentMethod: import(".prisma/client").$Enums.PaymentMethod;
            receivedById: string;
        })[];
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.InvoiceStatus;
        date: Date;
        clientId: string | null;
        appointmentId: string | null;
        invoiceNumber: string;
        subtotal: Prisma.Decimal;
        discount: Prisma.Decimal;
        loyaltyDiscount: Prisma.Decimal;
        manualDiscountType: string | null;
        manualDiscountValue: Prisma.Decimal;
        manualDiscountAmount: Prisma.Decimal;
        total: Prisma.Decimal;
        pointsEarned: number;
        pointsRedeemed: number;
        promoCodeId: string | null;
        promoDiscount: Prisma.Decimal;
        vipDiscount: Prisma.Decimal;
        cancelledAt: Date | null;
        cancelledById: string | null;
        cancellationReason: string | null;
    }>;
    /**
     * Generate unique sequential refund reference: REF-YYYYMMDD-XXXX
     */
    private generateRefundReference;
    /**
     * Manager-only: Cancel an eligible invoice (preserves record & full audit trail; never deletes).
     * - Unpaid invoices (DRAFT / PENDING_PAYMENT) -> status CANCELLED + restore retail stock.
     * - Paid invoices with unrefunded balance -> blocked with explicit instruction to issue refund first (or Refund & Cancel).
     * - Already fully refunded invoices -> records cancellation metadata (cancelledAt, cancelledById, cancellationReason) while keeping REFUNDED status.
     */
    cancelInvoice(id: string, data: CancelInvoiceInput, authUser: AuthContextUser): Promise<{
        paymentMethod: string;
        paymentStatus: string;
        cancelledByName: string | null;
        refundedAmount: number;
        pendingRefundAmount: number;
        remainingRefundableAmount: number;
        netPaidAmount: number;
        refunds: {
            amount: number;
            processedByName: string | null;
            processedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.RefundStatus;
            reason: string;
            failureReason: string | null;
            invoiceId: string;
            notes: string | null;
            reference: string;
            refundMethod: import(".prisma/client").$Enums.PaymentMethod;
            refundType: import(".prisma/client").$Enums.RefundType;
            processedById: string;
            refundedAt: Date | null;
        }[];
        client: {
            loyaltyPoints: number;
            id: string;
            phone: string;
            name: string;
            whatsapp: string | null;
            quartier: string | null;
            loyalty: {
                balance: number;
            } | null;
        } | null;
        clientName: string;
        clientPhone: string | null;
        phone: string | null;
        notes: string | null;
        paidAmount: number;
        remainingAmount: number;
        appointment: {
            id: string;
            status: import(".prisma/client").$Enums.AppointmentStatus;
            mainTechnicianId: string;
            appointmentDate: Date;
            appointmentTime: string;
            serviceSummary: string | null;
            notes: string | null;
            mainTechnician: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
            };
        } | null;
        cancelledBy: {
            staffProfile: {
                name: string;
            } | null;
            id: string;
            email: string;
        } | null;
        items: ({
            retailProduct: {
                id: string;
                name: string;
                category: import(".prisma/client").$Enums.RetailCategory;
                quantity: number;
            } | null;
            technician: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            invoiceId: string;
            price: Prisma.Decimal;
            serviceId: string | null;
            technicianId: string | null;
            appointmentServiceId: string | null;
            retailProductId: string | null;
            itemType: import(".prisma/client").$Enums.InvoiceItemType;
            productName: string | null;
            quantity: number;
        })[];
        payments: ({
            receivedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.PaymentStatus;
            invoiceId: string;
            notes: string | null;
            paidAt: Date;
            amount: Prisma.Decimal;
            paymentMethod: import(".prisma/client").$Enums.PaymentMethod;
            receivedById: string;
        })[];
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.InvoiceStatus;
        date: Date;
        clientId: string | null;
        appointmentId: string | null;
        invoiceNumber: string;
        subtotal: Prisma.Decimal;
        discount: Prisma.Decimal;
        loyaltyDiscount: Prisma.Decimal;
        manualDiscountType: string | null;
        manualDiscountValue: Prisma.Decimal;
        manualDiscountAmount: Prisma.Decimal;
        total: Prisma.Decimal;
        pointsEarned: number;
        pointsRedeemed: number;
        promoCodeId: string | null;
        promoDiscount: Prisma.Decimal;
        vipDiscount: Prisma.Decimal;
        cancelledAt: Date | null;
        cancelledById: string | null;
        cancellationReason: string | null;
    }>;
    /**
     * Manager-only: Record a customer refund (full or partial) on a paid invoice.
     * Uses row-level locking (FOR UPDATE) inside a transaction to prevent over-refunds & concurrent duplicates.
     * Explicitly records refundType = MANUAL (no automated payment gateway refund is triggered).
     * Pending/Failed refund records do NOT mutate invoice/payment status or revenue totals.
     */
    createRefund(invoiceId: string, data: CreateRefundInput, authUser: AuthContextUser): Promise<{
        refund: {
            amount: number;
            processedByName: string | null;
            processedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.RefundStatus;
            reason: string;
            failureReason: string | null;
            invoiceId: string;
            notes: string | null;
            reference: string;
            refundMethod: import(".prisma/client").$Enums.PaymentMethod;
            refundType: import(".prisma/client").$Enums.RefundType;
            processedById: string;
            refundedAt: Date | null;
        };
        invoice: {
            paymentMethod: string;
            paymentStatus: string;
            cancelledByName: string | null;
            refundedAmount: number;
            pendingRefundAmount: number;
            remainingRefundableAmount: number;
            netPaidAmount: number;
            refunds: {
                amount: number;
                processedByName: string | null;
                processedBy: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                    email: string;
                };
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.RefundStatus;
                reason: string;
                failureReason: string | null;
                invoiceId: string;
                notes: string | null;
                reference: string;
                refundMethod: import(".prisma/client").$Enums.PaymentMethod;
                refundType: import(".prisma/client").$Enums.RefundType;
                processedById: string;
                refundedAt: Date | null;
            }[];
            client: {
                loyaltyPoints: number;
                id: string;
                phone: string;
                name: string;
                whatsapp: string | null;
                quartier: string | null;
                loyalty: {
                    balance: number;
                } | null;
            } | null;
            clientName: string;
            clientPhone: string | null;
            phone: string | null;
            notes: string | null;
            paidAmount: number;
            remainingAmount: number;
            appointment: {
                id: string;
                status: import(".prisma/client").$Enums.AppointmentStatus;
                mainTechnicianId: string;
                appointmentDate: Date;
                appointmentTime: string;
                serviceSummary: string | null;
                notes: string | null;
                mainTechnician: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                };
            } | null;
            cancelledBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            } | null;
            items: ({
                retailProduct: {
                    id: string;
                    name: string;
                    category: import(".prisma/client").$Enums.RetailCategory;
                    quantity: number;
                } | null;
                technician: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                    email: string;
                } | null;
            } & {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                invoiceId: string;
                price: Prisma.Decimal;
                serviceId: string | null;
                technicianId: string | null;
                appointmentServiceId: string | null;
                retailProductId: string | null;
                itemType: import(".prisma/client").$Enums.InvoiceItemType;
                productName: string | null;
                quantity: number;
            })[];
            payments: ({
                receivedBy: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                    email: string;
                };
            } & {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.PaymentStatus;
                invoiceId: string;
                notes: string | null;
                paidAt: Date;
                amount: Prisma.Decimal;
                paymentMethod: import(".prisma/client").$Enums.PaymentMethod;
                receivedById: string;
            })[];
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.InvoiceStatus;
            date: Date;
            clientId: string | null;
            appointmentId: string | null;
            invoiceNumber: string;
            subtotal: Prisma.Decimal;
            discount: Prisma.Decimal;
            loyaltyDiscount: Prisma.Decimal;
            manualDiscountType: string | null;
            manualDiscountValue: Prisma.Decimal;
            manualDiscountAmount: Prisma.Decimal;
            total: Prisma.Decimal;
            pointsEarned: number;
            pointsRedeemed: number;
            promoCodeId: string | null;
            promoDiscount: Prisma.Decimal;
            vipDiscount: Prisma.Decimal;
            cancelledAt: Date | null;
            cancelledById: string | null;
            cancellationReason: string | null;
        };
    }>;
    /**
     * Manager-only: Transition a PENDING refund to COMPLETED or FAILED atomically.
     */
    updateRefundStatus(invoiceId: string, refundId: string, data: UpdateRefundStatusInput, authUser: AuthContextUser): Promise<{
        refund: {
            amount: number;
            processedByName: string | null;
            processedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.RefundStatus;
            reason: string;
            failureReason: string | null;
            invoiceId: string;
            notes: string | null;
            reference: string;
            refundMethod: import(".prisma/client").$Enums.PaymentMethod;
            refundType: import(".prisma/client").$Enums.RefundType;
            processedById: string;
            refundedAt: Date | null;
        };
        invoice: {
            paymentMethod: string;
            paymentStatus: string;
            cancelledByName: string | null;
            refundedAmount: number;
            pendingRefundAmount: number;
            remainingRefundableAmount: number;
            netPaidAmount: number;
            refunds: {
                amount: number;
                processedByName: string | null;
                processedBy: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                    email: string;
                };
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.RefundStatus;
                reason: string;
                failureReason: string | null;
                invoiceId: string;
                notes: string | null;
                reference: string;
                refundMethod: import(".prisma/client").$Enums.PaymentMethod;
                refundType: import(".prisma/client").$Enums.RefundType;
                processedById: string;
                refundedAt: Date | null;
            }[];
            client: {
                loyaltyPoints: number;
                id: string;
                phone: string;
                name: string;
                whatsapp: string | null;
                quartier: string | null;
                loyalty: {
                    balance: number;
                } | null;
            } | null;
            clientName: string;
            clientPhone: string | null;
            phone: string | null;
            notes: string | null;
            paidAmount: number;
            remainingAmount: number;
            appointment: {
                id: string;
                status: import(".prisma/client").$Enums.AppointmentStatus;
                mainTechnicianId: string;
                appointmentDate: Date;
                appointmentTime: string;
                serviceSummary: string | null;
                notes: string | null;
                mainTechnician: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                };
            } | null;
            cancelledBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            } | null;
            items: ({
                retailProduct: {
                    id: string;
                    name: string;
                    category: import(".prisma/client").$Enums.RetailCategory;
                    quantity: number;
                } | null;
                technician: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                    email: string;
                } | null;
            } & {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                invoiceId: string;
                price: Prisma.Decimal;
                serviceId: string | null;
                technicianId: string | null;
                appointmentServiceId: string | null;
                retailProductId: string | null;
                itemType: import(".prisma/client").$Enums.InvoiceItemType;
                productName: string | null;
                quantity: number;
            })[];
            payments: ({
                receivedBy: {
                    staffProfile: {
                        name: string;
                    } | null;
                    id: string;
                    email: string;
                };
            } & {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.PaymentStatus;
                invoiceId: string;
                notes: string | null;
                paidAt: Date;
                amount: Prisma.Decimal;
                paymentMethod: import(".prisma/client").$Enums.PaymentMethod;
                receivedById: string;
            })[];
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.InvoiceStatus;
            date: Date;
            clientId: string | null;
            appointmentId: string | null;
            invoiceNumber: string;
            subtotal: Prisma.Decimal;
            discount: Prisma.Decimal;
            loyaltyDiscount: Prisma.Decimal;
            manualDiscountType: string | null;
            manualDiscountValue: Prisma.Decimal;
            manualDiscountAmount: Prisma.Decimal;
            total: Prisma.Decimal;
            pointsEarned: number;
            pointsRedeemed: number;
            promoCodeId: string | null;
            promoDiscount: Prisma.Decimal;
            vipDiscount: Prisma.Decimal;
            cancelledAt: Date | null;
            cancelledById: string | null;
            cancellationReason: string | null;
        };
    }>;
    /**
     * Get refund history and refundable summary for a single invoice
     */
    getInvoiceRefunds(invoiceId: string): Promise<{
        summary: {
            invoiceId: string;
            invoiceNumber: string;
            invoiceStatus: import(".prisma/client").$Enums.InvoiceStatus;
            originalAmount: number;
            paidAmount: number;
            refundedAmount: number;
            pendingRefundAmount: number;
            remainingRefundableAmount: number;
            refundMode: string;
        };
        refunds: {
            amount: number;
            processedByName: string | null;
            processedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.RefundStatus;
            reason: string;
            failureReason: string | null;
            invoiceId: string;
            notes: string | null;
            reference: string;
            refundMethod: import(".prisma/client").$Enums.PaymentMethod;
            refundType: import(".prisma/client").$Enums.RefundType;
            processedById: string;
            refundedAt: Date | null;
        }[];
    }>;
    /**
     * Manager-only: Paginated global refund history for financial reports & audit
     */
    getAllRefunds(query: RefundQueryFilter): Promise<{
        refunds: {
            amount: number;
            processedByName: string | null;
            clientName: string;
            invoiceNumber: string | null;
            invoice: {
                client: {
                    id: string;
                    phone: string;
                    name: string;
                } | null;
                id: string;
                status: import(".prisma/client").$Enums.InvoiceStatus;
                clientName: string | null;
                invoiceNumber: string;
                total: Prisma.Decimal;
            };
            processedBy: {
                staffProfile: {
                    name: string;
                } | null;
                id: string;
                email: string;
            };
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.RefundStatus;
            reason: string;
            failureReason: string | null;
            invoiceId: string;
            notes: string | null;
            reference: string;
            refundMethod: import(".prisma/client").$Enums.PaymentMethod;
            refundType: import(".prisma/client").$Enums.RefundType;
            processedById: string;
            refundedAt: Date | null;
        }[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
}
export declare const invoicesService: InvoicesService;
//# sourceMappingURL=invoices.service.d.ts.map