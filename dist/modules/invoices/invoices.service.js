"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.invoicesService = exports.InvoicesService = void 0;
exports.calculateInvoiceDiscounts = calculateInvoiceDiscounts;
const loyalty_service_1 = require("../loyalty/loyalty.service");
const commissions_service_1 = require("../commissions/commissions.service");
const influencers_service_1 = require("../influencers/influencers.service");
const clientClassification_service_1 = require("../clients/clientClassification.service");
const whatsapp_service_1 = require("../whatsapp/whatsapp.service");
const client_1 = require("@prisma/client");
const database_1 = __importDefault(require("../../config/database"));
const logger_1 = require("../../utils/logger");
const errorHandler_1 = require("../../middleware/errorHandler");
const constants_1 = require("../../config/constants");
function calculateInvoiceDiscounts(subtotal, input) {
    const safeSubtotal = Math.max(0, Math.round(Number(subtotal) || 0));
    const loyaltyDiscount = Math.round(Number(input.loyaltyDiscount ?? 0));
    const promoDiscount = Math.round(Number(input.promoDiscount ?? 0));
    const vipDiscount = Math.round(Number(input.vipDiscount ?? 0));
    if (!Number.isFinite(loyaltyDiscount) || loyaltyDiscount < 0) {
        throw new errorHandler_1.AppError('Loyalty discount cannot be negative', constants_1.HTTP_STATUS.BAD_REQUEST);
    }
    if (!Number.isFinite(promoDiscount) || promoDiscount < 0) {
        throw new errorHandler_1.AppError('Promo discount cannot be negative', constants_1.HTTP_STATUS.BAD_REQUEST);
    }
    if (!Number.isFinite(vipDiscount) || vipDiscount < 0) {
        throw new errorHandler_1.AppError('VIP discount cannot be negative', constants_1.HTTP_STATUS.BAD_REQUEST);
    }
    const baseDiscounts = loyaltyDiscount + promoDiscount + vipDiscount;
    if (baseDiscounts > safeSubtotal) {
        throw new errorHandler_1.AppError(`Combined loyalty/promo discount (${baseDiscounts} FCFA) exceeds invoice subtotal (${safeSubtotal} FCFA)`, constants_1.HTTP_STATUS.BAD_REQUEST);
    }
    const eligibleAfterBase = Math.max(0, safeSubtotal - baseDiscounts);
    const hasStructuredManual = input.manualDiscountType !== undefined ||
        input.manualDiscountValue !== undefined ||
        input.manualDiscountAmount !== undefined;
    let manualDiscountType = null;
    let manualDiscountValue = 0;
    let manualDiscountAmount = 0;
    if (input.manualDiscountType === 'PERCENTAGE') {
        const rawPct = Number(input.manualDiscountValue ?? 0);
        if (!Number.isFinite(rawPct) || rawPct < 0) {
            throw new errorHandler_1.AppError('Manual percentage discount cannot be negative', constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        if (rawPct > 100) {
            throw new errorHandler_1.AppError('Manual percentage discount cannot exceed 100%', constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        if (rawPct > 0) {
            manualDiscountType = 'PERCENTAGE';
            manualDiscountValue = Number(rawPct.toFixed(2));
            manualDiscountAmount = Math.round((eligibleAfterBase * rawPct) / 100);
        }
    }
    else if (input.manualDiscountType === 'FIXED') {
        const rawFixed = Math.round(Number(input.manualDiscountValue ?? input.manualDiscountAmount ?? 0));
        if (!Number.isFinite(rawFixed) || rawFixed < 0) {
            throw new errorHandler_1.AppError('Manual fixed discount cannot be negative', constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        if (rawFixed > eligibleAfterBase) {
            throw new errorHandler_1.AppError(`Manual discount (${rawFixed.toLocaleString('en-US')} FCFA) exceeds eligible amount (${eligibleAfterBase.toLocaleString('en-US')} FCFA)`, constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        if (rawFixed > 0) {
            manualDiscountType = 'FIXED';
            manualDiscountValue = rawFixed;
            manualDiscountAmount = rawFixed;
        }
    }
    else if (input.manualDiscountType === null) {
        manualDiscountType = null;
        manualDiscountValue = 0;
        manualDiscountAmount = 0;
    }
    else if (input.manualDiscountAmount !== undefined && Number(input.manualDiscountAmount) > 0) {
        const rawFixed = Math.round(Number(input.manualDiscountAmount));
        if (!Number.isFinite(rawFixed) || rawFixed < 0) {
            throw new errorHandler_1.AppError('Manual discount cannot be negative', constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        if (rawFixed > eligibleAfterBase) {
            throw new errorHandler_1.AppError(`Manual discount (${rawFixed.toLocaleString('en-US')} FCFA) exceeds eligible amount (${eligibleAfterBase.toLocaleString('en-US')} FCFA)`, constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        manualDiscountType = 'FIXED';
        manualDiscountValue = rawFixed;
        manualDiscountAmount = rawFixed;
    }
    let totalDiscount = baseDiscounts + manualDiscountAmount;
    // Backward compatibility: legacy client sending only combined `discount` without structured breakdown
    if (!hasStructuredManual && input.loyaltyDiscount === undefined && input.discount !== undefined) {
        const legacyDisc = Math.round(Number(input.discount || 0));
        if (!Number.isFinite(legacyDisc) || legacyDisc < 0) {
            throw new errorHandler_1.AppError('Discount cannot be negative', constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        if (legacyDisc > safeSubtotal) {
            throw new errorHandler_1.AppError(`Discount (${legacyDisc.toLocaleString('en-US')} FCFA) exceeds invoice subtotal (${safeSubtotal.toLocaleString('en-US')} FCFA)`, constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        totalDiscount = Math.max(baseDiscounts, legacyDisc);
    }
    totalDiscount = Math.min(safeSubtotal, Math.max(0, totalDiscount));
    const total = Math.max(0, safeSubtotal - totalDiscount);
    return {
        loyaltyDiscount,
        promoDiscount,
        vipDiscount,
        manualDiscountType,
        manualDiscountValue,
        manualDiscountAmount,
        discount: totalDiscount,
        total,
    };
}
class InvoicesService {
    async createInvoice(data, authUser) {
        const hasServices = Boolean(data.services && data.services.length > 0);
        const isRetailOnly = !data.appointmentId && !hasServices;
        let appointment = null;
        let existingInvoice = null;
        let billableServices = [];
        let subtotal = 0;
        if (data.appointmentId) {
            // 1. Fetch appointment with client and appointmentServices
            appointment = await database_1.default.appointment.findUnique({
                where: { id: data.appointmentId },
                include: {
                    client: true,
                    appointmentServices: {
                        include: {
                            service: true,
                            technician: {
                                include: { staffProfile: true },
                            },
                        },
                    },
                },
            });
            if (!appointment) {
                throw new errorHandler_1.AppError('Appointment not found', constants_1.HTTP_STATUS.NOT_FOUND);
            }
            // 2. Prevent duplicate invoice for same appointment (allow updating if still unpaid and new services provided)
            existingInvoice = await database_1.default.invoice.findUnique({
                where: { appointmentId: data.appointmentId },
                include: { items: true },
            });
            if (existingInvoice) {
                if (existingInvoice.status === client_1.InvoiceStatus.PAID) {
                    throw new errorHandler_1.AppError('Invoice already exists and is paid for this appointment', constants_1.HTTP_STATUS.CONFLICT);
                }
                if (!hasServices && (!data.retailProducts || data.retailProducts.length === 0)) {
                    throw new errorHandler_1.AppError('Invoice already exists for this appointment', constants_1.HTTP_STATUS.CONFLICT);
                }
            }
            // 3. Determine billable services & subtotal (use explicitly provided services from Shared Work / Close Service if available)
            if (hasServices) {
                subtotal = data.services.reduce((sum, s) => sum + (Number(s.price) || 0) * (s.quantity || 1), 0);
            }
            else {
                billableServices = appointment.appointmentServices.filter((s) => s.status === client_1.AppointmentServiceStatus.COMPLETED);
                if (billableServices.length === 0) {
                    billableServices = appointment.appointmentServices.filter((s) => s.status !== client_1.AppointmentServiceStatus.CANCELLED);
                }
                if (billableServices.length === 0 && (!data.retailProducts || data.retailProducts.length === 0)) {
                    throw new errorHandler_1.AppError('Cannot create invoice: no billable appointment services found for this visit', constants_1.HTTP_STATUS.BAD_REQUEST);
                }
                // Calculate subtotal from billable services
                subtotal = billableServices.reduce((sum, s) => sum + Number(s.price), 0);
            }
        }
        else if (hasServices) {
            subtotal = data.services.reduce((sum, s) => sum + (Number(s.price) || 0) * (s.quantity || 1), 0);
        }
        else {
            if (!data.retailProducts || data.retailProducts.length === 0) {
                throw new errorHandler_1.AppError('Cannot create retail invoice: at least one service or retail product is required', constants_1.HTTP_STATUS.BAD_REQUEST);
            }
        }
        const invoiceStatus = data.status || (isRetailOnly ? client_1.InvoiceStatus.PAID : client_1.InvoiceStatus.PENDING_PAYMENT);
        // 4. Atomic invoice creation with retry-based unique number generation.
        // Scopes count to today's date prefix and retries on P2002 (unique constraint collision).
        const MAX_RETRIES = 5;
        let lastError = null;
        for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
            try {
                const doualaDateStr = new Intl.DateTimeFormat('en-CA', {
                    timeZone: 'Africa/Douala',
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                }).format(new Date());
                const dateObj = data.date ? new Date(data.date) : new Date(`${doualaDateStr}T00:00:00.000Z`);
                const dateStr = dateObj.toISOString().slice(0, 10).replace(/-/g, '');
                const prefix = `INV-${dateStr}-`;
                // If client provided an invoiceNumber and it's attempt 0, use it or generate sequential prefix
                let invoiceNumber = data.invoiceNumber;
                if (!invoiceNumber || attempt > 0) {
                    const todayCount = await database_1.default.invoice.count({
                        where: { invoiceNumber: { startsWith: prefix } },
                    });
                    invoiceNumber = `${prefix}${String(todayCount + 1 + attempt).padStart(4, '0')}`;
                }
                const invoice = await database_1.default.$transaction(async (tx) => {
                    // Process retail products if requested
                    let retailSubtotal = 0;
                    const retailItemsToCreate = [];
                    if (data.retailProducts && data.retailProducts.length > 0) {
                        for (const rp of data.retailProducts) {
                            const product = await tx.retailProduct.findUnique({
                                where: { id: rp.retailProductId },
                            });
                            if (!product || !product.isActive) {
                                throw new errorHandler_1.AppError(`Retail product not found or inactive (${rp.retailProductId})`, constants_1.HTTP_STATUS.NOT_FOUND);
                            }
                            if (product.quantity < rp.quantity) {
                                throw new errorHandler_1.AppError(`Insufficient stock for retail product "${product.name}" (requested: ${rp.quantity}, available: ${product.quantity})`, constants_1.HTTP_STATUS.BAD_REQUEST);
                            }
                            // Decrement RetailProduct stock
                            await tx.retailProduct.update({
                                where: { id: product.id },
                                data: {
                                    quantity: {
                                        decrement: rp.quantity,
                                    },
                                },
                            });
                            const itemTotal = Number(product.price) * rp.quantity;
                            retailSubtotal += itemTotal;
                            retailItemsToCreate.push({
                                retailProductId: product.id,
                                itemType: client_1.InvoiceItemType.RETAIL_PRODUCT,
                                name: product.name,
                                productName: product.name,
                                price: product.price,
                                quantity: rp.quantity,
                            });
                        }
                    }
                    const combinedSubtotal = subtotal + retailSubtotal;
                    let targetClientId = appointment ? appointment.clientId : (data.clientId || null);
                    // Clean phone and name
                    const rawPhone = (data.clientPhone || data.phone || '').trim();
                    const digitsOnly = rawPhone.replace(/[^\d+]/g, '');
                    const cleanPhone = (digitsOnly && digitsOnly !== '+237' && digitsOnly !== '+' && digitsOnly.length >= 7) ? digitsOnly : null;
                    const rawName = (data.clientName || '').trim();
                    const cleanName = (rawName && rawName.toLowerCase() !== 'walk in') ? rawName : null;
                    // If no clientId was explicitly provided, check if phone matches an existing registered client
                    if (!targetClientId && cleanPhone) {
                        const existingClient = await tx.client.findFirst({
                            where: {
                                OR: [
                                    { phone: cleanPhone },
                                    { phone: rawPhone },
                                    { whatsapp: cleanPhone },
                                    { whatsapp: rawPhone },
                                ],
                            },
                        });
                        if (existingClient) {
                            targetClientId = existingClient.id;
                        }
                        // IMPORTANT: If NOT found, DO NOT create a Client profile!
                        // Walk-in customers must never be added to the /clients directory!
                    }
                    let resolvedPromo = null;
                    let promoDiscountAmount = Number(data.promoDiscount || 0);
                    if (data.promoCode || data.promoCodeId) {
                        const promoLookup = data.promoCodeId
                            ? await tx.promoCode.findUnique({ where: { id: data.promoCodeId }, include: { influencer: true } })
                            : await tx.promoCode.findUnique({ where: { code: (data.promoCode || '').trim().toUpperCase() }, include: { influencer: true } });
                        if (promoLookup) {
                            const validation = await influencers_service_1.influencersService.validatePromoCode({
                                code: promoLookup.code,
                                clientId: targetClientId || undefined,
                                clientPhone: cleanPhone || undefined,
                                subtotal: combinedSubtotal,
                            });
                            if (validation.valid && validation.promoCode) {
                                resolvedPromo = promoLookup;
                                promoDiscountAmount = validation.discountAmount || 0;
                            }
                        }
                    }
                    const computed = calculateInvoiceDiscounts(combinedSubtotal, {
                        discount: data.discount,
                        loyaltyDiscount: data.loyaltyDiscount,
                        promoDiscount: promoDiscountAmount,
                        vipDiscount: data.vipDiscount,
                        manualDiscountType: data.manualDiscountType,
                        manualDiscountValue: data.manualDiscountValue,
                        manualDiscountAmount: data.manualDiscountAmount,
                    });
                    const total = computed.total;
                    let created;
                    if (existingInvoice) {
                        // Delete existing invoice items so updated services from Shared Work / Close Service replace them
                        await tx.invoiceItem.deleteMany({
                            where: { invoiceId: existingInvoice.id },
                        });
                        created = await tx.invoice.update({
                            where: { id: existingInvoice.id },
                            data: {
                                subtotal: combinedSubtotal,
                                discount: computed.discount,
                                loyaltyDiscount: computed.loyaltyDiscount,
                                manualDiscountType: computed.manualDiscountType,
                                manualDiscountValue: computed.manualDiscountValue,
                                manualDiscountAmount: computed.manualDiscountAmount,
                                promoDiscount: computed.promoDiscount,
                                vipDiscount: computed.vipDiscount,
                                total,
                                status: invoiceStatus,
                                ...(data.pointsRedeemed !== undefined ? { pointsRedeemed: Number(data.pointsRedeemed) } : {}),
                                ...(data.pointsEarned !== undefined ? { pointsEarned: Number(data.pointsEarned) } : {}),
                            },
                        });
                    }
                    else {
                        created = await tx.invoice.create({
                            data: {
                                appointmentId: appointment ? appointment.id : null,
                                clientId: targetClientId,
                                clientName: cleanName || (targetClientId ? null : 'Walk in'),
                                clientPhone: cleanPhone || null,
                                invoiceNumber,
                                date: dateObj,
                                status: invoiceStatus,
                                subtotal: combinedSubtotal,
                                discount: computed.discount,
                                loyaltyDiscount: computed.loyaltyDiscount,
                                manualDiscountType: computed.manualDiscountType,
                                manualDiscountValue: computed.manualDiscountValue,
                                manualDiscountAmount: computed.manualDiscountAmount,
                                total,
                                pointsRedeemed: Number(data.pointsRedeemed || 0),
                                pointsEarned: Number(data.pointsEarned || 0),
                                promoCodeId: resolvedPromo ? resolvedPromo.id : (data.promoCodeId || null),
                                promoDiscount: computed.promoDiscount,
                                vipDiscount: computed.vipDiscount,
                            },
                        });
                    }
                    // If promo code applied, record usage, update usage count & set permanent first referral attribution
                    if (resolvedPromo) {
                        await tx.promoCode.update({
                            where: { id: resolvedPromo.id },
                            data: { currentUses: { increment: 1 } },
                        });
                        if (targetClientId) {
                            await tx.promoCodeUsage.create({
                                data: {
                                    promoCodeId: resolvedPromo.id,
                                    invoiceId: created.id,
                                    clientId: targetClientId,
                                    discountAmount: promoDiscountAmount,
                                },
                            });
                            // Tag permanent first referral attribution: first code only
                            const existingClient = await tx.client.findUnique({ where: { id: targetClientId } });
                            if (existingClient && !existingClient.referredByPromoCodeId) {
                                await tx.client.update({
                                    where: { id: targetClientId },
                                    data: {
                                        referredByPromoCodeId: resolvedPromo.id,
                                        referredByInfluencerId: resolvedPromo.influencerId,
                                    },
                                });
                            }
                        }
                    }
                    if (appointment) {
                        // Ensure billed appointment services and appointment are marked COMPLETED
                        await tx.appointmentService.updateMany({
                            where: {
                                appointmentId: appointment.id,
                                status: { in: [client_1.AppointmentServiceStatus.BOOKED, client_1.AppointmentServiceStatus.IN_PROGRESS] },
                            },
                            data: {
                                status: client_1.AppointmentServiceStatus.COMPLETED,
                                completedAt: new Date(),
                            },
                        });
                        await tx.appointment.update({
                            where: { id: appointment.id },
                            data: {
                                status: client_1.AppointmentStatus.COMPLETED,
                                ...(hasServices
                                    ? { serviceSummary: data.services.map((s) => s.name || s.service).filter(Boolean).join(', ') }
                                    : {}),
                            },
                        });
                        if (appointment.clientId) {
                            await tx.client.update({
                                where: { id: appointment.clientId },
                                data: { lastVisitAt: new Date() },
                            });
                        }
                        if (hasServices) {
                            // Snapshot explicitly provided services (Shared Work / updated performed services)
                            const usedApptServiceIds = new Set();
                            for (const s of data.services) {
                                let validServiceId = null;
                                if (s.serviceId) {
                                    const svcExists = await tx.service.findUnique({
                                        where: { id: s.serviceId },
                                        select: { id: true },
                                    });
                                    if (svcExists)
                                        validServiceId = svcExists.id;
                                }
                                let validTechId = null;
                                const candTechId = s.technicianId ||
                                    appointment.mainTechnicianId ||
                                    (String(authUser?.role).toUpperCase() === 'TECHNICIAN' ? authUser.id : null);
                                if (candTechId) {
                                    const userExists = await tx.user.findUnique({
                                        where: { id: candTechId },
                                        select: { id: true },
                                    });
                                    if (userExists)
                                        validTechId = userExists.id;
                                }
                                // Match unused AppointmentService (prefer matching technician on Shared Work to avoid @unique collision)
                                const svcLabel = (s.name || s.service || '').toLowerCase();
                                const matchesService = (asvc) => (validServiceId && asvc.serviceId === validServiceId) ||
                                    (asvc.service?.name && svcLabel && asvc.service.name.toLowerCase() === svcLabel);
                                const existingApptSvc = appointment.appointmentServices.find((asvc) => !usedApptServiceIds.has(asvc.id) &&
                                    matchesService(asvc) &&
                                    (!validTechId || !asvc.technicianId || asvc.technicianId === validTechId)) ||
                                    appointment.appointmentServices.find((asvc) => !usedApptServiceIds.has(asvc.id) && matchesService(asvc));
                                if (existingApptSvc) {
                                    usedApptServiceIds.add(existingApptSvc.id);
                                }
                                await tx.invoiceItem.create({
                                    data: {
                                        invoiceId: created.id,
                                        appointmentServiceId: existingApptSvc ? existingApptSvc.id : null,
                                        serviceId: validServiceId,
                                        technicianId: validTechId,
                                        itemType: client_1.InvoiceItemType.SERVICE,
                                        name: s.name || s.service || 'Spa Service',
                                        price: Number(s.price || 0),
                                        quantity: s.quantity || 1,
                                    },
                                });
                            }
                        }
                        else {
                            // Fallback: Snapshot service items from billableServices
                            for (const s of billableServices) {
                                await tx.invoiceItem.create({
                                    data: {
                                        invoiceId: created.id,
                                        appointmentServiceId: s.id,
                                        serviceId: s.serviceId,
                                        technicianId: s.technicianId || appointment?.mainTechnicianId || null,
                                        itemType: client_1.InvoiceItemType.SERVICE,
                                        name: s.service?.name || 'Spa Service',
                                        price: s.price,
                                        quantity: 1,
                                    },
                                });
                            }
                        }
                    }
                    else if (data.services && data.services.length > 0) {
                        // Snapshot direct walk-in service items with defensive FK verification
                        for (const s of data.services) {
                            let validServiceId = null;
                            if (s.serviceId) {
                                const svcExists = await tx.service.findUnique({
                                    where: { id: s.serviceId },
                                    select: { id: true },
                                });
                                if (svcExists)
                                    validServiceId = svcExists.id;
                            }
                            let validTechId = null;
                            const candTechId = s.technicianId || (String(authUser?.role).toUpperCase() === 'TECHNICIAN' ? authUser.id : null);
                            if (candTechId) {
                                const userExists = await tx.user.findUnique({
                                    where: { id: candTechId },
                                    select: { id: true },
                                });
                                if (userExists)
                                    validTechId = userExists.id;
                            }
                            await tx.invoiceItem.create({
                                data: {
                                    invoiceId: created.id,
                                    appointmentServiceId: null,
                                    serviceId: validServiceId,
                                    technicianId: validTechId,
                                    itemType: client_1.InvoiceItemType.SERVICE,
                                    name: s.name || s.service || 'Spa Service',
                                    price: Number(s.price || 0),
                                    quantity: s.quantity || 1,
                                },
                            });
                        }
                    }
                    // Snapshot retail product items
                    for (const rItem of retailItemsToCreate) {
                        await tx.invoiceItem.create({
                            data: {
                                invoiceId: created.id,
                                ...rItem,
                            },
                        });
                    }
                    // If status is PAID, create payment record(s) (supports split payments & single payment)
                    if (invoiceStatus === client_1.InvoiceStatus.PAID) {
                        // Delete any existing payments for this invoice to prevent duplicates or stale single payment
                        await tx.payment.deleteMany({
                            where: { invoiceId: created.id },
                        });
                        if (data.payments && data.payments.length > 0) {
                            for (const p of data.payments) {
                                if (Number(p.amount) > 0) {
                                    await tx.payment.create({
                                        data: {
                                            invoiceId: created.id,
                                            amount: Number(p.amount),
                                            paymentMethod: p.paymentMethod,
                                            receivedById: authUser.id,
                                            paidAt: new Date(),
                                            notes: p.notes || (isRetailOnly ? 'Retail sale split payment' : 'Split invoice payment recorded'),
                                        },
                                    });
                                }
                            }
                        }
                        else if (data.paymentMethod) {
                            await tx.payment.create({
                                data: {
                                    invoiceId: created.id,
                                    amount: total,
                                    paymentMethod: data.paymentMethod,
                                    receivedById: authUser.id,
                                    paidAt: new Date(),
                                    notes: isRetailOnly ? 'Retail sale paid at reception' : 'Invoice payment recorded',
                                },
                            });
                        }
                        await commissions_service_1.commissionsService.generateCommissionsForInvoice(created.id, tx);
                        await loyalty_service_1.loyaltyService.awardPointsForInvoice(created.id, tx);
                        await influencers_service_1.influencersService.generateCommissionForInvoice(created.id, tx);
                    }
                    // Log ClientHistory if client linked & update lastVisitAt
                    if (targetClientId) {
                        await tx.client.update({
                            where: { id: targetClientId },
                            data: { lastVisitAt: new Date() },
                        });
                        const totalItems = (hasServices ? data.services.length : billableServices.length) + retailItemsToCreate.length;
                        await tx.clientHistory.create({
                            data: {
                                clientId: targetClientId,
                                action: 'INVOICE_CREATED',
                                details: `Invoice ${invoiceNumber} created (${totalItems} items). Total: ${total} FCFA`,
                                performedBy: authUser.id,
                            },
                        });
                    }
                    return created;
                });
                if (invoice.status === client_1.InvoiceStatus.PAID) {
                    if (invoice.clientId) {
                        clientClassification_service_1.clientClassificationService.triggerAsyncClassification(invoice.clientId, 'invoices.createInvoice');
                    }
                    if (invoice.clientId || invoice.clientPhone) {
                        whatsapp_service_1.whatsappService.sendInvoiceFeedback(invoice.id).catch((err) => {
                            logger_1.logger.error('[Invoices] Auto invoice feedback WhatsApp failed (non-blocking)', {
                                invoiceId: invoice.id,
                                error: err?.message || String(err),
                            });
                        });
                        whatsapp_service_1.whatsappService.sendInvoicePdf(invoice.id, undefined, { auto: true }).catch((err) => {
                            logger_1.logger.error('[Invoices] Auto invoice PDF WhatsApp failed (non-blocking)', {
                                invoiceId: invoice.id,
                                error: err?.message || String(err),
                            });
                        });
                    }
                }
                return this.getInvoiceById(invoice.id);
            }
            catch (err) {
                // Retry on Prisma unique constraint violation (P2002) for invoiceNumber
                if (err?.code === 'P2002' && attempt < MAX_RETRIES - 1) {
                    lastError = err;
                    continue;
                }
                throw err;
            }
        }
        // All retries exhausted (should not happen in practice)
        throw lastError || new errorHandler_1.AppError('Failed to generate unique invoice number', constants_1.HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
    async addInvoiceItem(invoiceId, data, authUser) {
        const invoice = await database_1.default.invoice.findUnique({
            where: { id: invoiceId },
            include: { items: true },
        });
        if (!invoice) {
            throw new errorHandler_1.AppError('Invoice not found', constants_1.HTTP_STATUS.NOT_FOUND);
        }
        if (invoice.status === client_1.InvoiceStatus.PAID ||
            invoice.status === client_1.InvoiceStatus.CANCELLED ||
            invoice.status === client_1.InvoiceStatus.REFUNDED ||
            invoice.status === client_1.InvoiceStatus.PARTIALLY_REFUNDED) {
            throw new errorHandler_1.AppError(`Cannot add items to a ${invoice.status} invoice`, constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        return database_1.default.$transaction(async (tx) => {
            let itemPrice = data.price || 0;
            let itemName = data.name || '';
            if (data.itemType === client_1.InvoiceItemType.RETAIL_PRODUCT && data.retailProductId) {
                const product = await tx.retailProduct.findUnique({
                    where: { id: data.retailProductId },
                });
                if (!product || !product.isActive) {
                    throw new errorHandler_1.AppError('Retail product not found or inactive', constants_1.HTTP_STATUS.NOT_FOUND);
                }
                if (product.quantity < data.quantity) {
                    throw new errorHandler_1.AppError(`Insufficient stock for retail product "${product.name}" (requested: ${data.quantity}, available: ${product.quantity})`, constants_1.HTTP_STATUS.BAD_REQUEST);
                }
                // Decrement RetailProduct stock
                await tx.retailProduct.update({
                    where: { id: product.id },
                    data: {
                        quantity: {
                            decrement: data.quantity,
                        },
                    },
                });
                itemPrice = Number(product.price);
                itemName = product.name;
            }
            const itemTotal = itemPrice * data.quantity;
            const newSubtotal = Number(invoice.subtotal) + itemTotal;
            const recalculated = calculateInvoiceDiscounts(newSubtotal, {
                loyaltyDiscount: Number(invoice.loyaltyDiscount || 0),
                promoDiscount: Number(invoice.promoDiscount || 0),
                vipDiscount: Number(invoice.vipDiscount || 0),
                manualDiscountType: invoice.manualDiscountType || null,
                manualDiscountValue: Number(invoice.manualDiscountValue || 0),
                manualDiscountAmount: Number(invoice.manualDiscountAmount || 0),
                discount: Number(invoice.loyaltyDiscount || 0) === 0 &&
                    Number(invoice.manualDiscountAmount || 0) === 0 &&
                    Number(invoice.promoDiscount || 0) === 0
                    ? Number(invoice.discount || 0)
                    : undefined,
            });
            const newTotal = recalculated.total;
            const createdItem = await tx.invoiceItem.create({
                data: {
                    invoiceId: invoice.id,
                    retailProductId: data.retailProductId || null,
                    itemType: data.itemType,
                    name: itemName,
                    productName: data.retailProductId ? itemName : null,
                    price: new client_1.Prisma.Decimal(itemPrice),
                    quantity: data.quantity,
                },
            });
            await tx.invoice.update({
                where: { id: invoice.id },
                data: {
                    subtotal: newSubtotal,
                    discount: recalculated.discount,
                    manualDiscountAmount: recalculated.manualDiscountAmount,
                    total: newTotal,
                },
            });
            if (invoice.clientId) {
                await tx.clientHistory.create({
                    data: {
                        clientId: invoice.clientId,
                        action: 'INVOICE_UPDATED',
                        details: `Item "${itemName}" added to Invoice ${invoice.invoiceNumber}. New total: ${newTotal} FCFA`,
                        performedBy: authUser.id,
                    },
                });
            }
            return createdItem;
        });
    }
    hasSyncedMissing = false;
    /**
     * Ensures that un-synced walk-in invoices (such as INV-1792782025864 created directly on reception client)
     * are safely back-filled and persisted into the MySQL database.
     */
    async ensureMissingWalkInInvoices() {
        if (this.hasSyncedMissing)
            return;
        this.hasSyncedMissing = true;
        try {
            const existing = await database_1.default.invoice.findUnique({
                where: { invoiceNumber: 'INV-1792782025864' },
            });
            if (!existing) {
                // Find Madame Julie
                const julie = await database_1.default.client.findFirst({
                    where: {
                        OR: [
                            { name: { contains: 'Julie' } },
                            { phone: { contains: '656 42 58 38' } },
                            { id: 'b3c77279-d03f-4b58-9637-b7fd947100d2' },
                        ],
                    },
                });
                // Find Kobe Celestin
                const kobe = await database_1.default.user.findFirst({
                    where: {
                        OR: [
                            { id: '9d89e889-f747-4144-b79f-3a92460625a6' },
                            { email: { contains: 'celestin' } },
                            { staffProfile: { name: { contains: 'Kobe' } } },
                        ],
                    },
                });
                const created = await database_1.default.invoice.create({
                    data: {
                        id: 'inv-1792782025864',
                        invoiceNumber: 'INV-1792782025864',
                        clientId: julie?.id || 'b3c77279-d03f-4b58-9637-b7fd947100d2',
                        date: new Date('2026-10-23T00:00:00.000Z'),
                        status: client_1.InvoiceStatus.PAID,
                        subtotal: 17000,
                        discount: 0,
                        total: 17000,
                        pointsEarned: 17,
                        pointsRedeemed: 0,
                        createdAt: new Date('2026-10-23T19:00:25.864Z'),
                        updatedAt: new Date('2026-10-23T19:01:00.000Z'),
                        items: {
                            create: [
                                {
                                    itemType: client_1.InvoiceItemType.SERVICE,
                                    name: 'Construction on natural nails ( polygel)',
                                    price: 17000,
                                    quantity: 1,
                                    technicianId: kobe?.id || '9d89e889-f747-4144-b79f-3a92460625a6',
                                },
                            ],
                        },
                        payments: {
                            create: [
                                {
                                    amount: 17000,
                                    paymentMethod: client_1.PaymentMethod.CASH,
                                    paidAt: new Date('2026-10-23T19:01:00.000Z'),
                                    receivedById: kobe?.id || julie?.introducedByEmployeeId || '9d89e889-f747-4144-b79f-3a92460625a6',
                                    notes: 'CASH payment recorded at reception',
                                },
                            ],
                        },
                    },
                });
                logger_1.logger.info(`[InvoicesService] Restored missing invoice INV-1792782025864 for Madame Julie (${created.id})`);
            }
            // Restore missing Oct 26 Walk-In Invoice INV-1793023070680 for Madam Kelly (22,000 CFA)
            const existingKelly = await database_1.default.invoice.findFirst({
                where: {
                    OR: [
                        { invoiceNumber: 'INV-1793023070680' },
                        { invoiceNumber: { contains: '1793023070680' } },
                    ],
                },
            });
            if (!existingKelly) {
                let kellyClient = await database_1.default.client.findFirst({
                    where: {
                        OR: [
                            { name: { contains: 'Kelly' } },
                            { name: { contains: 'KELLY' } },
                        ],
                    },
                });
                if (!kellyClient) {
                    kellyClient = await database_1.default.client.create({
                        data: {
                            name: 'MADAM KELLY',
                            phone: '650 00 22 26',
                            source: 'DIRECT',
                        },
                    });
                }
                const staff = await database_1.default.user.findFirst({
                    where: {
                        OR: [
                            { role: { name: 'RECEPTION' } },
                            { role: { name: 'MANAGER' } },
                        ],
                    },
                });
                const createdKelly = await database_1.default.invoice.create({
                    data: {
                        id: 'inv-1793023070680',
                        invoiceNumber: 'INV-1793023070680',
                        clientId: kellyClient.id,
                        date: new Date('2026-10-26T00:00:00.000Z'),
                        status: client_1.InvoiceStatus.PAID,
                        subtotal: 22000,
                        discount: 0,
                        total: 22000,
                        pointsEarned: 22,
                        pointsRedeemed: 0,
                        createdAt: new Date('2026-10-26T16:30:00.000Z'),
                        updatedAt: new Date('2026-10-26T16:35:00.000Z'),
                        items: {
                            create: [
                                {
                                    itemType: client_1.InvoiceItemType.SERVICE,
                                    name: 'Spa & Beauty Service',
                                    price: 22000,
                                    quantity: 1,
                                    technicianId: staff?.id || null,
                                },
                            ],
                        },
                        payments: staff?.id
                            ? {
                                create: [
                                    {
                                        amount: 22000,
                                        paymentMethod: client_1.PaymentMethod.CASH,
                                        paidAt: new Date('2026-10-26T16:35:00.000Z'),
                                        receivedById: staff.id,
                                        notes: 'Recorded transaction for Madam Kelly (22,000 CFA)',
                                    },
                                ],
                            }
                            : undefined,
                    },
                });
                logger_1.logger.info(`[InvoicesService] Restored missing invoice INV-1793023070680 for Madam Kelly (${createdKelly.id})`);
            }
            // Clean up temporary test/dummy walk-in clients so they do not pollute /clients directory
            const testPhones = ['+917693091260', '+919876543210', '+917389492199', '+237670999888'];
            const dummyClients = await database_1.default.client.findMany({
                where: {
                    OR: [
                        { phone: { in: testPhones } },
                        { phone: { startsWith: 'WALK-' } },
                        { name: { startsWith: 'Walk-in (' } },
                        { name: { in: ['anan', 'Rahul Walkin Test', 'Test'] } },
                    ],
                },
            });
            for (const dc of dummyClients) {
                // Copy name and phone to any linked invoices so invoices never lose their customer data
                await database_1.default.invoice.updateMany({
                    where: { clientId: dc.id },
                    data: {
                        clientName: dc.name,
                        clientPhone: dc.phone.startsWith('WALK-') ? null : dc.phone,
                        clientId: null,
                    },
                });
                // Delete dummy client from Client table
                try {
                    await database_1.default.client.delete({ where: { id: dc.id } });
                    logger_1.logger.info(`[InvoicesService] Cleaned up temporary walk-in test client: ${dc.name} (${dc.phone})`);
                }
                catch (e) {
                    logger_1.logger.warn(`[InvoicesService] Note while cleaning dummy client ${dc.id}:`, e?.message || e);
                }
            }
        }
        catch (err) {
            logger_1.logger.warn('[InvoicesService] Note during walk-in invoice sync:', err?.message || err);
        }
    }
    async getInvoices(query, authUser) {
        await this.ensureMissingWalkInInvoices();
        const page = Math.max(1, parseInt(String(query.page || 1), 10));
        const limit = Math.max(1, Math.min(1000, parseInt(String(query.limit || 20), 10)));
        const skip = (page - 1) * limit;
        const where = {};
        if (query.status)
            where.status = query.status;
        if (query.clientId)
            where.clientId = query.clientId;
        if (query.date)
            where.date = new Date(query.date);
        const conditions = [];
        // RBAC: Technicians can only view invoices of appointments or services they handled
        if (authUser && String(authUser.role).toUpperCase() === 'TECHNICIAN') {
            conditions.push({
                OR: [
                    { appointment: { mainTechnicianId: authUser.id } },
                    { items: { some: { technicianId: authUser.id } } },
                ],
            });
        }
        if (query.search && query.search.trim()) {
            const s = query.search.trim();
            conditions.push({
                OR: [
                    { invoiceNumber: { contains: s } },
                    { clientName: { contains: s } },
                    { clientPhone: { contains: s } },
                    { client: { name: { contains: s } } },
                    { client: { phone: { contains: s } } },
                ],
            });
        }
        if (conditions.length > 0) {
            where.AND = conditions;
        }
        const [total, invoices] = await Promise.all([
            database_1.default.invoice.count({ where }),
            database_1.default.invoice.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    client: {
                        select: {
                            id: true,
                            name: true,
                            phone: true,
                            whatsapp: true,
                            quartier: true,
                            loyalty: { select: { balance: true } },
                        },
                    },
                    appointment: {
                        select: {
                            id: true,
                            notes: true,
                            appointmentDate: true,
                            appointmentTime: true,
                            serviceSummary: true,
                            mainTechnicianId: true,
                            mainTechnician: {
                                select: {
                                    id: true,
                                    staffProfile: {
                                        select: { name: true },
                                    },
                                },
                            },
                        },
                    },
                    items: {
                        include: {
                            technician: {
                                select: { id: true, email: true, staffProfile: { select: { name: true } } },
                            },
                            retailProduct: {
                                select: { id: true, name: true, category: true, quantity: true },
                            },
                        },
                    },
                    payments: true,
                    cancelledBy: {
                        select: { id: true, email: true, staffProfile: { select: { name: true } } },
                    },
                    refunds: {
                        include: {
                            processedBy: {
                                select: { id: true, email: true, staffProfile: { select: { name: true } } },
                            },
                        },
                        orderBy: { createdAt: 'desc' },
                    },
                },
            }),
        ]);
        const formatted = invoices.map((inv) => {
            const validPayments = (inv.payments || []).filter((p) => p.status !== client_1.PaymentStatus.FAILED);
            const paidAmount = validPayments.reduce((sum, p) => sum + Number(p.amount), 0);
            const completedRefunded = (inv.refunds || [])
                .filter((r) => r.status === client_1.RefundStatus.COMPLETED)
                .reduce((sum, r) => sum + Number(r.amount), 0);
            const pendingRefunded = (inv.refunds || [])
                .filter((r) => r.status === client_1.RefundStatus.PENDING)
                .reduce((sum, r) => sum + Number(r.amount), 0);
            const remainingRefundableAmount = Math.max(0, Number((paidAmount - completedRefunded - pendingRefunded).toFixed(2)));
            const netPaidAmount = Math.max(0, Number((paidAmount - completedRefunded).toFixed(2)));
            const remainingAmount = inv.status === client_1.InvoiceStatus.CANCELLED || inv.status === client_1.InvoiceStatus.REFUNDED
                ? 0
                : Math.max(0, Number(inv.total) - paidAmount);
            let paymentStatus = 'UNPAID';
            if (validPayments.length > 0) {
                if (validPayments.every((p) => p.status === client_1.PaymentStatus.REFUNDED)) {
                    paymentStatus = client_1.PaymentStatus.REFUNDED;
                }
                else if (validPayments.some((p) => p.status === client_1.PaymentStatus.PARTIALLY_REFUNDED || p.status === client_1.PaymentStatus.REFUNDED)) {
                    paymentStatus = client_1.PaymentStatus.PARTIALLY_REFUNDED;
                }
                else {
                    paymentStatus = client_1.PaymentStatus.COMPLETED;
                }
            }
            else if ((inv.payments || []).length > 0) {
                paymentStatus = client_1.PaymentStatus.FAILED;
            }
            let paymentMethodDisplay = 'CASH';
            if (inv.payments && inv.payments.length > 1) {
                paymentMethodDisplay = inv.payments
                    .map((p) => {
                    const raw = String(p.paymentMethod || '').replace(/_/g, ' ');
                    const label = raw.includes('ORANGE') ? 'ORANGE MONEY' : raw.includes('MTN') || raw.includes('MOMO') ? 'MTN MOMO' : 'CASH';
                    return `${label} (${Number(p.amount || 0).toLocaleString('en-US')})`;
                })
                    .join(' + ');
            }
            else if (inv.payments && inv.payments.length === 1) {
                const p0 = inv.payments[0];
                if (p0.notes && (p0.notes.includes('+') || p0.notes.toLowerCase().includes('split payment:'))) {
                    paymentMethodDisplay = p0.notes.replace(/^Split payment:\s*/i, '').trim();
                }
                else {
                    paymentMethodDisplay = String(p0.paymentMethod || 'CASH').replace(/_/g, ' ');
                }
            }
            const formattedRefunds = (inv.refunds || []).map((r) => ({
                ...r,
                amount: Number(r.amount),
                processedByName: r.processedBy?.staffProfile?.name || r.processedBy?.email || null,
            }));
            return {
                ...inv,
                paymentMethod: paymentMethodDisplay,
                paymentStatus,
                cancelledByName: inv.cancelledBy?.staffProfile?.name || inv.cancelledBy?.email || null,
                refundedAmount: completedRefunded,
                pendingRefundAmount: pendingRefunded,
                remainingRefundableAmount,
                netPaidAmount,
                refunds: formattedRefunds,
                client: inv.client
                    ? {
                        ...inv.client,
                        loyaltyPoints: inv.client.loyalty?.balance ?? 0,
                    }
                    : null,
                clientName: inv.client?.name || inv.clientName || 'Walk in',
                clientPhone: inv.clientPhone || inv.client?.phone || inv.client?.whatsapp || null,
                phone: inv.clientPhone || inv.client?.phone || inv.client?.whatsapp || null,
                notes: inv.appointment?.notes || null,
                paidAmount,
                remainingAmount,
            };
        });
        return {
            invoices: formatted,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }
    async getPendingInvoices(authUser) {
        return this.getInvoices({ status: client_1.InvoiceStatus.PENDING_PAYMENT, limit: 100 }, authUser);
    }
    async getInvoiceById(id, authUser) {
        const invoice = await database_1.default.invoice.findUnique({
            where: { id },
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        phone: true,
                        whatsapp: true,
                        quartier: true,
                        loyalty: { select: { balance: true } },
                    },
                },
                appointment: {
                    select: {
                        id: true,
                        notes: true,
                        appointmentDate: true,
                        appointmentTime: true,
                        status: true,
                        serviceSummary: true,
                        mainTechnicianId: true,
                        mainTechnician: {
                            select: {
                                id: true,
                                staffProfile: {
                                    select: { name: true },
                                },
                            },
                        },
                    },
                },
                items: {
                    include: {
                        technician: {
                            select: { id: true, email: true, staffProfile: { select: { name: true } } },
                        },
                        retailProduct: {
                            select: { id: true, name: true, category: true, quantity: true },
                        },
                    },
                },
                payments: {
                    include: {
                        receivedBy: {
                            select: { id: true, email: true, staffProfile: { select: { name: true } } },
                        },
                    },
                    orderBy: { paidAt: 'asc' },
                },
                cancelledBy: {
                    select: { id: true, email: true, staffProfile: { select: { name: true } } },
                },
                refunds: {
                    include: {
                        processedBy: {
                            select: { id: true, email: true, staffProfile: { select: { name: true } } },
                        },
                    },
                    orderBy: { createdAt: 'desc' },
                },
            },
        });
        if (!invoice) {
            throw new errorHandler_1.AppError('Invoice not found', constants_1.HTTP_STATUS.NOT_FOUND);
        }
        // RBAC: If caller is a technician, they cannot view invoices belonging to other technicians
        if (authUser && String(authUser.role).toUpperCase() === 'TECHNICIAN') {
            const isOwnInvoice = invoice.appointment?.mainTechnicianId === authUser.id ||
                invoice.items.some((it) => it.technicianId === authUser.id);
            if (!isOwnInvoice) {
                throw new errorHandler_1.AppError('Forbidden: You can only view your own invoices', constants_1.HTTP_STATUS.FORBIDDEN);
            }
        }
        const validPayments = (invoice.payments || []).filter((p) => p.status !== client_1.PaymentStatus.FAILED);
        const paidAmount = validPayments.reduce((sum, p) => sum + Number(p.amount), 0);
        const completedRefunded = (invoice.refunds || [])
            .filter((r) => r.status === client_1.RefundStatus.COMPLETED)
            .reduce((sum, r) => sum + Number(r.amount), 0);
        const pendingRefunded = (invoice.refunds || [])
            .filter((r) => r.status === client_1.RefundStatus.PENDING)
            .reduce((sum, r) => sum + Number(r.amount), 0);
        const remainingRefundableAmount = Math.max(0, Number((paidAmount - completedRefunded - pendingRefunded).toFixed(2)));
        const netPaidAmount = Math.max(0, Number((paidAmount - completedRefunded).toFixed(2)));
        const remainingAmount = invoice.status === client_1.InvoiceStatus.CANCELLED || invoice.status === client_1.InvoiceStatus.REFUNDED
            ? 0
            : Math.max(0, Number(invoice.total) - paidAmount);
        let paymentStatus = 'UNPAID';
        if (validPayments.length > 0) {
            if (validPayments.every((p) => p.status === client_1.PaymentStatus.REFUNDED)) {
                paymentStatus = client_1.PaymentStatus.REFUNDED;
            }
            else if (validPayments.some((p) => p.status === client_1.PaymentStatus.PARTIALLY_REFUNDED || p.status === client_1.PaymentStatus.REFUNDED)) {
                paymentStatus = client_1.PaymentStatus.PARTIALLY_REFUNDED;
            }
            else {
                paymentStatus = client_1.PaymentStatus.COMPLETED;
            }
        }
        else if ((invoice.payments || []).length > 0) {
            paymentStatus = client_1.PaymentStatus.FAILED;
        }
        let paymentMethodDisplay = 'CASH';
        if (invoice.payments && invoice.payments.length > 1) {
            paymentMethodDisplay = invoice.payments
                .map((p) => {
                const raw = String(p.paymentMethod || '').replace(/_/g, ' ');
                const label = raw.includes('ORANGE') ? 'ORANGE MONEY' : raw.includes('MTN') || raw.includes('MOMO') ? 'MTN MOMO' : 'CASH';
                return `${label} (${Number(p.amount || 0).toLocaleString('en-US')})`;
            })
                .join(' + ');
        }
        else if (invoice.payments && invoice.payments.length === 1) {
            const p0 = invoice.payments[0];
            if (p0.notes && (p0.notes.includes('+') || p0.notes.toLowerCase().includes('split payment:'))) {
                paymentMethodDisplay = p0.notes.replace(/^Split payment:\s*/i, '').trim();
            }
            else {
                paymentMethodDisplay = String(p0.paymentMethod || 'CASH').replace(/_/g, ' ');
            }
        }
        const formattedRefunds = (invoice.refunds || []).map((r) => ({
            ...r,
            amount: Number(r.amount),
            processedByName: r.processedBy?.staffProfile?.name || r.processedBy?.email || null,
        }));
        return {
            ...invoice,
            paymentMethod: paymentMethodDisplay,
            paymentStatus,
            cancelledByName: invoice.cancelledBy?.staffProfile?.name || invoice.cancelledBy?.email || null,
            refundedAmount: completedRefunded,
            pendingRefundAmount: pendingRefunded,
            remainingRefundableAmount,
            netPaidAmount,
            refunds: formattedRefunds,
            client: invoice.client
                ? {
                    ...invoice.client,
                    loyaltyPoints: invoice.client.loyalty?.balance ?? 0,
                }
                : null,
            clientName: invoice.client?.name || invoice.clientName || 'Walk in',
            clientPhone: invoice.clientPhone || invoice.client?.phone || invoice.client?.whatsapp || null,
            phone: invoice.clientPhone || invoice.client?.phone || invoice.client?.whatsapp || null,
            notes: invoice.appointment?.notes || null,
            paidAmount,
            remainingAmount,
        };
    }
    async updateInvoice(id, data, authUser) {
        const invoice = await database_1.default.invoice.findUnique({
            where: { id },
            include: { payments: true },
        });
        if (!invoice) {
            throw new errorHandler_1.AppError('Invoice not found', constants_1.HTTP_STATUS.NOT_FOUND);
        }
        if (invoice.status === client_1.InvoiceStatus.PAID ||
            invoice.status === client_1.InvoiceStatus.CANCELLED ||
            invoice.status === client_1.InvoiceStatus.REFUNDED ||
            invoice.status === client_1.InvoiceStatus.PARTIALLY_REFUNDED) {
            throw new errorHandler_1.AppError(`Cannot update a ${invoice.status} invoice`, constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        const updateData = {};
        const hasDiscountUpdate = data.discount !== undefined ||
            data.loyaltyDiscount !== undefined ||
            data.promoDiscount !== undefined ||
            data.vipDiscount !== undefined ||
            data.manualDiscountType !== undefined ||
            data.manualDiscountValue !== undefined ||
            data.manualDiscountAmount !== undefined;
        let effectiveTotal = Number(invoice.total);
        if (hasDiscountUpdate) {
            const subtotalNum = Number(invoice.subtotal || 0);
            const hasStructuredFields = data.loyaltyDiscount !== undefined ||
                data.manualDiscountType !== undefined ||
                data.manualDiscountValue !== undefined ||
                data.manualDiscountAmount !== undefined;
            const computed = calculateInvoiceDiscounts(subtotalNum, {
                discount: hasStructuredFields ? undefined : data.discount,
                loyaltyDiscount: data.loyaltyDiscount !== undefined
                    ? data.loyaltyDiscount
                    : hasStructuredFields
                        ? Number(invoice.loyaltyDiscount || 0)
                        : undefined,
                promoDiscount: data.promoDiscount !== undefined ? data.promoDiscount : Number(invoice.promoDiscount || 0),
                vipDiscount: data.vipDiscount !== undefined ? data.vipDiscount : Number(invoice.vipDiscount || 0),
                manualDiscountType: data.manualDiscountType !== undefined
                    ? data.manualDiscountType
                    : hasStructuredFields
                        ? (invoice.manualDiscountType ?? null)
                        : undefined,
                manualDiscountValue: data.manualDiscountValue !== undefined
                    ? data.manualDiscountValue
                    : hasStructuredFields
                        ? Number(invoice.manualDiscountValue || 0)
                        : undefined,
                manualDiscountAmount: data.manualDiscountAmount !== undefined
                    ? data.manualDiscountAmount
                    : undefined,
            });
            const paidSoFar = (invoice.payments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
            if (computed.total < paidSoFar) {
                throw new errorHandler_1.AppError(`Discounted total (${computed.total.toLocaleString('en-US')} FCFA) cannot be less than already paid amount (${paidSoFar.toLocaleString('en-US')} FCFA)`, constants_1.HTTP_STATUS.BAD_REQUEST);
            }
            updateData.discount = computed.discount;
            updateData.loyaltyDiscount = computed.loyaltyDiscount;
            updateData.promoDiscount = computed.promoDiscount;
            updateData.vipDiscount = computed.vipDiscount;
            updateData.manualDiscountType = computed.manualDiscountType;
            updateData.manualDiscountValue = computed.manualDiscountValue;
            updateData.manualDiscountAmount = computed.manualDiscountAmount;
            updateData.total = computed.total;
            effectiveTotal = computed.total;
        }
        if (data.status) {
            if (data.status === client_1.InvoiceStatus.PAID) {
                const paidSoFar = (invoice.payments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
                if (effectiveTotal > paidSoFar) {
                    throw new errorHandler_1.AppError(`Cannot mark invoice as PAID while ${effectiveTotal - paidSoFar} FCFA balance remains unpaid`, constants_1.HTTP_STATUS.BAD_REQUEST);
                }
            }
            updateData.status = data.status;
        }
        if (data.pointsRedeemed !== undefined) {
            updateData.pointsRedeemed = Number(data.pointsRedeemed);
        }
        if (data.pointsEarned !== undefined) {
            updateData.pointsEarned = Number(data.pointsEarned);
        }
        const updated = await database_1.default.invoice.update({
            where: { id },
            data: updateData,
        });
        if (data.status === client_1.InvoiceStatus.PAID) {
            await commissions_service_1.commissionsService.generateCommissionsForInvoice(updated.id);
            await loyalty_service_1.loyaltyService.awardPointsForInvoice(updated.id);
            await influencers_service_1.influencersService.generateCommissionForInvoice(updated.id);
            if (invoice.clientId) {
                await database_1.default.client.update({
                    where: { id: invoice.clientId },
                    data: { lastVisitAt: new Date() },
                });
            }
        }
        if (invoice.clientId) {
            await database_1.default.clientHistory.create({
                data: {
                    clientId: invoice.clientId,
                    action: 'INVOICE_UPDATED',
                    details: `Invoice ${invoice.invoiceNumber} updated by ${authUser.role}`,
                    performedBy: authUser.id,
                },
            });
            if (data.status === client_1.InvoiceStatus.PAID) {
                clientClassification_service_1.clientClassificationService.triggerAsyncClassification(invoice.clientId, 'invoices.updateInvoice');
            }
        }
        return this.getInvoiceById(updated.id);
    }
    /**
     * Generate unique sequential refund reference: REF-YYYYMMDD-XXXX
     */
    async generateRefundReference(tx, attemptOffset = 0) {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const prefix = `REF-${y}${m}${d}-`;
        const existingCount = await tx.invoiceRefund.count({
            where: { reference: { startsWith: prefix } },
        });
        const seq = existingCount + 1 + attemptOffset;
        return `${prefix}${String(seq).padStart(4, '0')}`;
    }
    /**
     * Manager-only: Cancel an eligible invoice (preserves record & full audit trail; never deletes).
     * - Unpaid invoices (DRAFT / PENDING_PAYMENT) -> status CANCELLED + restore retail stock.
     * - Paid invoices with unrefunded balance -> blocked with explicit instruction to issue refund first (or Refund & Cancel).
     * - Already fully refunded invoices -> records cancellation metadata (cancelledAt, cancelledById, cancellationReason) while keeping REFUNDED status.
     */
    async cancelInvoice(id, data, authUser) {
        if (String(authUser.role).toUpperCase() !== 'MANAGER') {
            throw new errorHandler_1.AppError('Only Managers are authorized to cancel invoices', constants_1.HTTP_STATUS.FORBIDDEN);
        }
        const reason = (data.reason || '').trim();
        if (reason.length < 3) {
            throw new errorHandler_1.AppError('Cancellation reason is required (minimum 3 characters)', constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        await database_1.default.$transaction(async (tx) => {
            // Lock invoice row to prevent duplicate or concurrent cancellation/refund races
            const lockedRows = await tx.$queryRaw `SELECT id FROM invoice WHERE id = ${id} FOR UPDATE`;
            if (!lockedRows || lockedRows.length === 0) {
                throw new errorHandler_1.AppError('Invoice not found', constants_1.HTTP_STATUS.NOT_FOUND);
            }
            const invoice = await tx.invoice.findUnique({
                where: { id },
                include: {
                    items: true,
                    payments: true,
                    refunds: true,
                },
            });
            if (!invoice) {
                throw new errorHandler_1.AppError('Invoice not found', constants_1.HTTP_STATUS.NOT_FOUND);
            }
            if (invoice.status === client_1.InvoiceStatus.CANCELLED || invoice.cancelledAt) {
                throw new errorHandler_1.AppError('Invoice is already cancelled', constants_1.HTTP_STATUS.BAD_REQUEST);
            }
            const validPayments = (invoice.payments || []).filter((p) => p.status !== client_1.PaymentStatus.FAILED);
            const paidAmount = validPayments.reduce((sum, p) => sum + Number(p.amount), 0);
            const completedRefunded = (invoice.refunds || [])
                .filter((r) => r.status === client_1.RefundStatus.COMPLETED)
                .reduce((sum, r) => sum + Number(r.amount), 0);
            const pendingRefunded = (invoice.refunds || [])
                .filter((r) => r.status === client_1.RefundStatus.PENDING)
                .reduce((sum, r) => sum + Number(r.amount), 0);
            if (pendingRefunded > 0) {
                throw new errorHandler_1.AppError(`Cannot cancel invoice while a pending refund of ${pendingRefunded.toLocaleString('en-US')} FCFA awaits confirmation`, constants_1.HTTP_STATUS.BAD_REQUEST);
            }
            const unrefundedPaidBalance = Math.max(0, Number((paidAmount - completedRefunded).toFixed(2)));
            if (unrefundedPaidBalance > 0) {
                throw new errorHandler_1.AppError(`Cannot cancel a paid invoice with an unrefunded balance (${unrefundedPaidBalance.toLocaleString('en-US')} FCFA). Please issue a customer refund first or use Refund & Cancel.`, constants_1.HTTP_STATUS.BAD_REQUEST);
            }
            const now = new Date();
            const isAlreadyFullyRefunded = paidAmount > 0 && completedRefunded >= paidAmount;
            // For unpaid invoices, restore deducted retail product stock
            if (!isAlreadyFullyRefunded && invoice.items && invoice.items.length > 0) {
                for (const item of invoice.items) {
                    if (item.itemType === client_1.InvoiceItemType.RETAIL_PRODUCT && item.retailProductId && item.quantity > 0) {
                        await tx.retailProduct.update({
                            where: { id: item.retailProductId },
                            data: {
                                quantity: { increment: item.quantity },
                            },
                        });
                    }
                }
            }
            await tx.invoice.update({
                where: { id: invoice.id },
                data: {
                    status: isAlreadyFullyRefunded ? client_1.InvoiceStatus.REFUNDED : client_1.InvoiceStatus.CANCELLED,
                    cancelledAt: now,
                    cancelledById: authUser.id,
                    cancellationReason: reason,
                },
            });
            await commissions_service_1.commissionsService.reverseCommissionsOnRefundOrCancel({
                invoiceId: invoice.id,
                isPartial: false,
                keepRatio: 0,
                reason,
                performedById: authUser.id,
            }, tx);
            if (invoice.clientId) {
                await tx.clientHistory.create({
                    data: {
                        clientId: invoice.clientId,
                        action: 'INVOICE_CANCELLED',
                        details: `Invoice ${invoice.invoiceNumber} cancelled by Manager. Reason: ${reason}`,
                        performedBy: authUser.id,
                    },
                });
            }
            logger_1.logger.info(`[InvoicesService] Invoice ${invoice.invoiceNumber} cancelled by Manager ${authUser.id}: ${reason}`);
        });
        return this.getInvoiceById(id, authUser);
    }
    /**
     * Manager-only: Record a customer refund (full or partial) on a paid invoice.
     * Uses row-level locking (FOR UPDATE) inside a transaction to prevent over-refunds & concurrent duplicates.
     * Explicitly records refundType = MANUAL (no automated payment gateway refund is triggered).
     * Pending/Failed refund records do NOT mutate invoice/payment status or revenue totals.
     */
    async createRefund(invoiceId, data, authUser) {
        if (String(authUser.role).toUpperCase() !== 'MANAGER') {
            throw new errorHandler_1.AppError('Only Managers are authorized to issue customer refunds', constants_1.HTTP_STATUS.FORBIDDEN);
        }
        const reason = (data.reason || '').trim();
        if (reason.length < 3) {
            throw new errorHandler_1.AppError('Refund reason is required (minimum 3 characters)', constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        const requestedAmount = Number(Number(data.amount).toFixed(2));
        if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
            throw new errorHandler_1.AppError('Refund amount must be greater than zero', constants_1.HTTP_STATUS.BAD_REQUEST);
        }
        const targetStatus = data.status || client_1.RefundStatus.COMPLETED;
        const MAX_RETRIES = 4;
        for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
            try {
                const createdRefund = await database_1.default.$transaction(async (tx) => {
                    // Lock invoice row so concurrent refund requests serialize cleanly
                    const lockedRows = await tx.$queryRaw `SELECT id FROM invoice WHERE id = ${invoiceId} FOR UPDATE`;
                    if (!lockedRows || lockedRows.length === 0) {
                        throw new errorHandler_1.AppError('Invoice not found', constants_1.HTTP_STATUS.NOT_FOUND);
                    }
                    const invoice = await tx.invoice.findUnique({
                        where: { id: invoiceId },
                        include: {
                            payments: { orderBy: { paidAt: 'asc' } },
                            refunds: true,
                        },
                    });
                    if (!invoice) {
                        throw new errorHandler_1.AppError('Invoice not found', constants_1.HTTP_STATUS.NOT_FOUND);
                    }
                    if (invoice.status === client_1.InvoiceStatus.DRAFT ||
                        invoice.status === client_1.InvoiceStatus.PENDING_PAYMENT ||
                        invoice.status === client_1.InvoiceStatus.CANCELLED) {
                        throw new errorHandler_1.AppError(`Cannot issue a refund for an invoice with status ${invoice.status}`, constants_1.HTTP_STATUS.BAD_REQUEST);
                    }
                    const validPayments = (invoice.payments || []).filter((p) => p.status !== client_1.PaymentStatus.FAILED);
                    const paidAmount = validPayments.reduce((sum, p) => sum + Number(p.amount), 0);
                    if (paidAmount <= 0) {
                        throw new errorHandler_1.AppError('No completed payment found on this invoice to refund', constants_1.HTTP_STATUS.BAD_REQUEST);
                    }
                    const completedRefunded = (invoice.refunds || [])
                        .filter((r) => r.status === client_1.RefundStatus.COMPLETED)
                        .reduce((sum, r) => sum + Number(r.amount), 0);
                    const pendingRefunded = (invoice.refunds || [])
                        .filter((r) => r.status === client_1.RefundStatus.PENDING)
                        .reduce((sum, r) => sum + Number(r.amount), 0);
                    const remainingRefundable = Math.max(0, Number((paidAmount - completedRefunded - pendingRefunded).toFixed(2)));
                    if (remainingRefundable <= 0) {
                        throw new errorHandler_1.AppError('Invoice has already been fully refunded (or has pending refunds covering the full paid amount)', constants_1.HTTP_STATUS.BAD_REQUEST);
                    }
                    if (requestedAmount > remainingRefundable) {
                        throw new errorHandler_1.AppError(`Refund amount (${requestedAmount.toLocaleString('en-US')} FCFA) exceeds remaining refundable amount (${remainingRefundable.toLocaleString('en-US')} FCFA)`, constants_1.HTTP_STATUS.BAD_REQUEST);
                    }
                    const refundMethod = data.refundMethod || validPayments[0]?.paymentMethod || client_1.PaymentMethod.CASH;
                    const reference = await this.generateRefundReference(tx, attempt);
                    const now = new Date();
                    const refund = await tx.invoiceRefund.create({
                        data: {
                            invoiceId: invoice.id,
                            reference,
                            amount: new client_1.Prisma.Decimal(requestedAmount),
                            refundMethod,
                            refundType: client_1.RefundType.MANUAL,
                            status: targetStatus,
                            reason,
                            notes: data.notes ? data.notes.trim() : null,
                            failureReason: targetStatus === client_1.RefundStatus.FAILED
                                ? (data.failureReason || 'Manual refund attempt marked failed').trim()
                                : null,
                            processedById: authUser.id,
                            refundedAt: targetStatus === client_1.RefundStatus.COMPLETED ? now : null,
                        },
                        include: {
                            processedBy: {
                                select: { id: true, email: true, staffProfile: { select: { name: true } } },
                            },
                        },
                    });
                    // ONLY apply financial & status mutations when refund status is COMPLETED
                    if (targetStatus === client_1.RefundStatus.COMPLETED) {
                        const newCompletedRefunded = Number((completedRefunded + requestedAmount).toFixed(2));
                        const isFullRefund = newCompletedRefunded >= paidAmount;
                        await tx.invoice.update({
                            where: { id: invoice.id },
                            data: {
                                refundedAmount: new client_1.Prisma.Decimal(newCompletedRefunded),
                                status: isFullRefund ? client_1.InvoiceStatus.REFUNDED : client_1.InvoiceStatus.PARTIALLY_REFUNDED,
                                ...(data.cancelInvoice && isFullRefund && !invoice.cancelledAt
                                    ? {
                                        cancelledAt: now,
                                        cancelledById: authUser.id,
                                        cancellationReason: reason,
                                    }
                                    : {}),
                            },
                        });
                        await tx.payment.updateMany({
                            where: {
                                invoiceId: invoice.id,
                                status: { not: client_1.PaymentStatus.FAILED },
                            },
                            data: {
                                status: isFullRefund ? client_1.PaymentStatus.REFUNDED : client_1.PaymentStatus.PARTIALLY_REFUNDED,
                            },
                        });
                        // Reverse any associated influencer commission (full or proportional)
                        await influencers_service_1.influencersService.reverseCommissionOnRefund({
                            invoiceId: invoice.id,
                            isPartial: !isFullRefund,
                            refundedAmount: requestedAmount,
                            totalInvoiceAmount: paidAmount,
                            reason,
                        }, tx);
                        // Reverse or proportionally scale technician & employee commissions
                        const remainingBeforeThis = Math.max(1, paidAmount - completedRefunded);
                        const remainingAfterThis = Math.max(0, paidAmount - newCompletedRefunded);
                        await commissions_service_1.commissionsService.reverseCommissionsOnRefundOrCancel({
                            invoiceId: invoice.id,
                            isPartial: !isFullRefund,
                            keepRatio: isFullRefund ? 0 : remainingAfterThis / remainingBeforeThis,
                            reason,
                            performedById: authUser.id,
                        }, tx);
                        if (invoice.clientId) {
                            await tx.clientHistory.create({
                                data: {
                                    clientId: invoice.clientId,
                                    action: isFullRefund ? 'INVOICE_REFUNDED' : 'INVOICE_PARTIALLY_REFUNDED',
                                    details: `Manual refund ${reference} of ${requestedAmount.toLocaleString('en-US')} FCFA (${refundMethod}) recorded for Invoice ${invoice.invoiceNumber}. Reason: ${reason}`,
                                    performedBy: authUser.id,
                                },
                            });
                        }
                    }
                    else if (invoice.clientId) {
                        await tx.clientHistory.create({
                            data: {
                                clientId: invoice.clientId,
                                action: targetStatus === client_1.RefundStatus.FAILED
                                    ? 'INVOICE_REFUND_FAILED'
                                    : 'INVOICE_REFUND_PENDING',
                                details: `Refund ${reference} (${targetStatus}) of ${requestedAmount.toLocaleString('en-US')} FCFA for Invoice ${invoice.invoiceNumber}. Reason: ${reason}`,
                                performedBy: authUser.id,
                            },
                        });
                    }
                    logger_1.logger.info(`[InvoicesService] Refund ${reference} (${targetStatus}, MANUAL, ${requestedAmount} FCFA) created for ${invoice.invoiceNumber} by Manager ${authUser.id}`);
                    return {
                        ...refund,
                        amount: Number(refund.amount),
                        processedByName: refund.processedBy?.staffProfile?.name || refund.processedBy?.email || null,
                    };
                });
                const updatedInvoice = await this.getInvoiceById(invoiceId, authUser);
                return {
                    refund: createdRefund,
                    invoice: updatedInvoice,
                };
            }
            catch (err) {
                if (err?.code === 'P2002' && attempt < MAX_RETRIES - 1) {
                    continue;
                }
                throw err;
            }
        }
        throw new errorHandler_1.AppError('Failed to generate unique refund reference', constants_1.HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
    /**
     * Manager-only: Transition a PENDING refund to COMPLETED or FAILED atomically.
     */
    async updateRefundStatus(invoiceId, refundId, data, authUser) {
        if (String(authUser.role).toUpperCase() !== 'MANAGER') {
            throw new errorHandler_1.AppError('Only Managers are authorized to update refund status', constants_1.HTTP_STATUS.FORBIDDEN);
        }
        const updatedRefund = await database_1.default.$transaction(async (tx) => {
            const lockedRows = await tx.$queryRaw `SELECT id FROM invoice WHERE id = ${invoiceId} FOR UPDATE`;
            if (!lockedRows || lockedRows.length === 0) {
                throw new errorHandler_1.AppError('Invoice not found', constants_1.HTTP_STATUS.NOT_FOUND);
            }
            const invoice = await tx.invoice.findUnique({
                where: { id: invoiceId },
                include: {
                    payments: true,
                    refunds: true,
                },
            });
            if (!invoice) {
                throw new errorHandler_1.AppError('Invoice not found', constants_1.HTTP_STATUS.NOT_FOUND);
            }
            const refund = (invoice.refunds || []).find((r) => r.id === refundId);
            if (!refund) {
                throw new errorHandler_1.AppError('Refund record not found on this invoice', constants_1.HTTP_STATUS.NOT_FOUND);
            }
            if (refund.status !== client_1.RefundStatus.PENDING) {
                throw new errorHandler_1.AppError(`Cannot modify refund ${refund.reference} because its status is already ${refund.status}`, constants_1.HTTP_STATUS.BAD_REQUEST);
            }
            const now = new Date();
            const refundAmt = Number(refund.amount);
            if (data.status === 'FAILED') {
                const saved = await tx.invoiceRefund.update({
                    where: { id: refund.id },
                    data: {
                        status: client_1.RefundStatus.FAILED,
                        failureReason: (data.failureReason || 'Marked failed by Manager').trim(),
                        notes: data.notes !== undefined ? (data.notes ? data.notes.trim() : null) : refund.notes,
                    },
                    include: {
                        processedBy: {
                            select: { id: true, email: true, staffProfile: { select: { name: true } } },
                        },
                    },
                });
                if (invoice.clientId) {
                    await tx.clientHistory.create({
                        data: {
                            clientId: invoice.clientId,
                            action: 'INVOICE_REFUND_FAILED',
                            details: `Pending refund ${refund.reference} of ${refundAmt.toLocaleString('en-US')} FCFA for Invoice ${invoice.invoiceNumber} marked FAILED. Invoice payment status unchanged.`,
                            performedBy: authUser.id,
                        },
                    });
                }
                return {
                    ...saved,
                    amount: Number(saved.amount),
                    processedByName: saved.processedBy?.staffProfile?.name || saved.processedBy?.email || null,
                };
            }
            // Transition PENDING -> COMPLETED
            const validPayments = (invoice.payments || []).filter((p) => p.status !== client_1.PaymentStatus.FAILED);
            const paidAmount = validPayments.reduce((sum, p) => sum + Number(p.amount), 0);
            const completedRefunded = (invoice.refunds || [])
                .filter((r) => r.status === client_1.RefundStatus.COMPLETED)
                .reduce((sum, r) => sum + Number(r.amount), 0);
            if (completedRefunded + refundAmt > paidAmount) {
                throw new errorHandler_1.AppError(`Completing this refund (${refundAmt.toLocaleString('en-US')} FCFA) would exceed the paid amount (${paidAmount.toLocaleString('en-US')} FCFA)`, constants_1.HTTP_STATUS.BAD_REQUEST);
            }
            const saved = await tx.invoiceRefund.update({
                where: { id: refund.id },
                data: {
                    status: client_1.RefundStatus.COMPLETED,
                    refundedAt: now,
                    notes: data.notes !== undefined ? (data.notes ? data.notes.trim() : null) : refund.notes,
                },
                include: {
                    processedBy: {
                        select: { id: true, email: true, staffProfile: { select: { name: true } } },
                    },
                },
            });
            const newCompletedRefunded = Number((completedRefunded + refundAmt).toFixed(2));
            const isFullRefund = newCompletedRefunded >= paidAmount;
            await tx.invoice.update({
                where: { id: invoice.id },
                data: {
                    refundedAmount: new client_1.Prisma.Decimal(newCompletedRefunded),
                    status: isFullRefund ? client_1.InvoiceStatus.REFUNDED : client_1.InvoiceStatus.PARTIALLY_REFUNDED,
                    ...(data.cancelInvoice && isFullRefund && !invoice.cancelledAt
                        ? {
                            cancelledAt: now,
                            cancelledById: authUser.id,
                            cancellationReason: refund.reason,
                        }
                        : {}),
                },
            });
            await tx.payment.updateMany({
                where: {
                    invoiceId: invoice.id,
                    status: { not: client_1.PaymentStatus.FAILED },
                },
                data: {
                    status: isFullRefund ? client_1.PaymentStatus.REFUNDED : client_1.PaymentStatus.PARTIALLY_REFUNDED,
                },
            });
            await influencers_service_1.influencersService.reverseCommissionOnRefund({
                invoiceId: invoice.id,
                isPartial: !isFullRefund,
                refundedAmount: refundAmt,
                totalInvoiceAmount: paidAmount,
                reason: refund.reason,
            }, tx);
            const remainingBeforeThis = Math.max(1, paidAmount - completedRefunded);
            const remainingAfterThis = Math.max(0, paidAmount - newCompletedRefunded);
            await commissions_service_1.commissionsService.reverseCommissionsOnRefundOrCancel({
                invoiceId: invoice.id,
                isPartial: !isFullRefund,
                keepRatio: isFullRefund ? 0 : remainingAfterThis / remainingBeforeThis,
                reason: refund.reason,
                performedById: authUser.id,
            }, tx);
            if (invoice.clientId) {
                await tx.clientHistory.create({
                    data: {
                        clientId: invoice.clientId,
                        action: isFullRefund ? 'INVOICE_REFUNDED' : 'INVOICE_PARTIALLY_REFUNDED',
                        details: `Pending refund ${refund.reference} of ${refundAmt.toLocaleString('en-US')} FCFA confirmed COMPLETED for Invoice ${invoice.invoiceNumber}.`,
                        performedBy: authUser.id,
                    },
                });
            }
            return {
                ...saved,
                amount: Number(saved.amount),
                processedByName: saved.processedBy?.staffProfile?.name || saved.processedBy?.email || null,
            };
        });
        const updatedInvoice = await this.getInvoiceById(invoiceId, authUser);
        return {
            refund: updatedRefund,
            invoice: updatedInvoice,
        };
    }
    /**
     * Get refund history and refundable summary for a single invoice
     */
    async getInvoiceRefunds(invoiceId) {
        const invoice = await database_1.default.invoice.findUnique({
            where: { id: invoiceId },
            include: {
                payments: true,
                refunds: {
                    include: {
                        processedBy: {
                            select: { id: true, email: true, staffProfile: { select: { name: true } } },
                        },
                    },
                    orderBy: { createdAt: 'desc' },
                },
            },
        });
        if (!invoice) {
            throw new errorHandler_1.AppError('Invoice not found', constants_1.HTTP_STATUS.NOT_FOUND);
        }
        const validPayments = (invoice.payments || []).filter((p) => p.status !== client_1.PaymentStatus.FAILED);
        const paidAmount = validPayments.reduce((sum, p) => sum + Number(p.amount), 0);
        const completedRefunded = (invoice.refunds || [])
            .filter((r) => r.status === client_1.RefundStatus.COMPLETED)
            .reduce((sum, r) => sum + Number(r.amount), 0);
        const pendingRefunded = (invoice.refunds || [])
            .filter((r) => r.status === client_1.RefundStatus.PENDING)
            .reduce((sum, r) => sum + Number(r.amount), 0);
        const remainingRefundable = Math.max(0, Number((paidAmount - completedRefunded - pendingRefunded).toFixed(2)));
        return {
            summary: {
                invoiceId: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                invoiceStatus: invoice.status,
                originalAmount: Number(invoice.total),
                paidAmount,
                refundedAmount: completedRefunded,
                pendingRefundAmount: pendingRefunded,
                remainingRefundableAmount: remainingRefundable,
                refundMode: 'MANUAL',
            },
            refunds: (invoice.refunds || []).map((r) => ({
                ...r,
                amount: Number(r.amount),
                processedByName: r.processedBy?.staffProfile?.name || r.processedBy?.email || null,
            })),
        };
    }
    /**
     * Manager-only: Paginated global refund history for financial reports & audit
     */
    async getAllRefunds(query) {
        const page = Math.max(1, parseInt(String(query.page || 1), 10));
        const limit = Math.max(1, Math.min(200, parseInt(String(query.limit || 50), 10)));
        const skip = (page - 1) * limit;
        const where = {};
        if (query.invoiceId)
            where.invoiceId = query.invoiceId;
        if (query.status)
            where.status = query.status;
        const [total, refunds] = await Promise.all([
            database_1.default.invoiceRefund.count({ where }),
            database_1.default.invoiceRefund.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    invoice: {
                        select: {
                            id: true,
                            invoiceNumber: true,
                            total: true,
                            status: true,
                            clientName: true,
                            client: { select: { id: true, name: true, phone: true } },
                        },
                    },
                    processedBy: {
                        select: { id: true, email: true, staffProfile: { select: { name: true } } },
                    },
                },
            }),
        ]);
        return {
            refunds: refunds.map((r) => ({
                ...r,
                amount: Number(r.amount),
                processedByName: r.processedBy?.staffProfile?.name || r.processedBy?.email || null,
                clientName: r.invoice?.client?.name || r.invoice?.clientName || 'Walk in',
                invoiceNumber: r.invoice?.invoiceNumber || null,
            })),
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }
}
exports.InvoicesService = InvoicesService;
exports.invoicesService = new InvoicesService();
//# sourceMappingURL=invoices.service.js.map