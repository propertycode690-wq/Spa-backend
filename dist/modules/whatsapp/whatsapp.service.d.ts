import { WhatsAppAutomationType, UpdateAutomationInput, SendCustomMessageInput, ProcessRemindersResult, DailyCloseTriggerInput, MessageLogsQueryFilter, AuthContextUser } from './whatsapp.types';
export declare function normalizeAutomationType(input: string): WhatsAppAutomationType;
export declare class WhatsAppService {
    /**
     * Default bilingual message templates for all automations (Phase 2A).
     */
    private readonly defaultTemplates;
    private hasSeeded;
    /**
     * Automatically ensure default templates are seeded in database if table is empty.
     */
    ensureSeededAutomations(): Promise<void>;
    /**
     * Get all automation configurations (strictly the 9 active canonical types).
     */
    getAutomations(): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        type: import(".prisma/client").$Enums.WhatsAppAutomationType;
        template: string;
        templateEn: string | null;
        templateFr: string | null;
        timing: string | null;
    }[]>;
    /**
     * Get single automation configuration.
     */
    getAutomationByType(type: WhatsAppAutomationType): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        type: import(".prisma/client").$Enums.WhatsAppAutomationType;
        template: string;
        templateEn: string | null;
        templateFr: string | null;
        timing: string | null;
    }>;
    /**
     * Update automation configuration (Manager only).
     * Direct upsert executes in a single database round-trip (~100-200ms).
     * Module 2 Rule 6: Cannot activate template unless both English and French versions are valid.
     */
    updateAutomation(type: WhatsAppAutomationType, input: UpdateAutomationInput): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        type: import(".prisma/client").$Enums.WhatsAppAutomationType;
        template: string;
        templateEn: string | null;
        templateFr: string | null;
        timing: string | null;
    }>;
    /**
     * Compiles template string by substituting placeholders with real data.
     */
    compileTemplate(template: string, placeholders: Record<string, string | number>): string;
    /**
     * Normalize client preferred language to 'EN' | 'FR' | 'BOTH' (default 'FR').
     */
    normalizeLanguage(lang?: string | null): 'EN' | 'FR' | 'BOTH';
    /**
     * Resolve client preferred language from DB (defaults to 'FR').
     */
    private getClientLanguage;
    /**
     * Compile an automation template setting according to preferred language ('EN' | 'FR' | 'BOTH').
     * - FR strictly uses templateFr (no English fallback — dispatchMessage enforces blocking if missing).
     * - EN uses templateEn || template.
     * - BOTH combines FR and EN messages in a single delivery so multi-guard idempotency stays intact.
     */
    private compileLocalizedMessage;
    /**
     * Core dispatch logic with strict idempotency check and audit logging.
     */
    dispatchMessage(params: {
        recipientPhone: string;
        message: string;
        idempotencyKey: string;
        automationType?: WhatsAppAutomationType;
        clientId?: string;
        appointmentId?: string;
        invoiceId?: string;
        templateName?: string;
        templateVariables?: (string | number)[];
        templateLanguage?: string;
        skipActiveCheck?: boolean;
        skipAppointmentDedupe?: boolean;
        isStaffMessage?: boolean;
    }): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    }>;
    /**
     * 1. Birthday greeting trigger
     */
    triggerBirthday(clientId: string, year?: number): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    }>;
    /**
     * 2. Anniversary greeting trigger
     */
    triggerAnniversary(clientId: string, year?: number): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    }>;
    /**
     * Process Celebration Greetings (Birthday & Anniversary)
     */
    processCelebrationReminders(): Promise<{
        processedClients: number;
        birthdaysSent: number;
        anniversariesSent: number;
        skippedCount: number;
    }>;
    /**
     * 3. Database-driven Scheduled Appointment Reminder Processor (24h and 2h)
     * Uses NotificationEventBuilder to query and assemble reminder events channel-independently.
     */
    processScheduledReminders(): Promise<ProcessRemindersResult>;
    /**
     * 4. After-Service Thank You Trigger
     */
    triggerAfterService(appointmentId: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    }>;
    /**
     * 5. Payment Confirmation Trigger
     */
    triggerPaymentConfirmation(invoiceId: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    }>;
    /**
     * Check if a receipt was already sent for this invoice
     */
    getInvoiceReceiptStatus(invoiceId: string): Promise<{
        alreadySent: boolean;
        lastSentAt: Date | null;
        recipientPhone: string | null;
        messageId: string | null;
    }>;
    /**
     * Send official Invoice PDF as an attached document via WhatsApp Cloud API
     * - Supports per-invoice deduplication for automated sends (`options.auto = true`).
     * - Allows intentional manual resend when `options.forceResend = true`.
     */
    sendInvoicePdf(invoiceId: string, recipientPhoneOverride?: string, options?: {
        auto?: boolean;
        forceResend?: boolean;
    }): Promise<{
        alreadySent: boolean;
        skipped: boolean;
        success: boolean;
        status: string;
        failureReason: string;
        errorCode: null;
        errorCategory: null;
        log: null;
        filename: string;
    } | {
        alreadySent: boolean;
        success: boolean;
        status: import("../notifications").NotificationDeliveryStatus;
        failureReason: string | null;
        errorCode: string | number | null;
        errorCategory: import("../notifications").MetaErrorCategory | null;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
        filename: string;
        skipped?: undefined;
    }>;
    /**
     * Dispatch feedback request with rating link immediately when payment is collected
     */
    sendInvoiceFeedback(invoiceId: string, recipientPhoneOverride?: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    }>;
    /**
     * 6. Rebooking Reminder Trigger with Anti-Spam Guards
     */
    triggerRebooking(clientId: string, businessDate?: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    } | {
        alreadySent: boolean;
        skipped: boolean;
        reason: string;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    } | {
        alreadySent: boolean;
        skipped: boolean;
        reason: any;
        log: {
            status: any;
        };
    }>;
    /**
     * Process Rebooking Reminders Batch
     * Strictly targets clients with completed visits >= 30 days ago, NO recent visits, NO recent invoices, and NO upcoming bookings.
     */
    processRebookingReminders(clientId?: string): Promise<{
        processedCount: number;
        sentCount: number;
        skippedCount: number;
        details: ({
            alreadySent: boolean;
            log: {
                message: string;
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
                failureReason: string | null;
                providerMessageId: string | null;
                sentAt: Date | null;
                idempotencyKey: string;
                clientId: string | null;
                appointmentId: string | null;
                invoiceId: string | null;
                recipientPhone: string;
                automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
                scheduledFor: Date | null;
            };
        } | {
            alreadySent: boolean;
            skipped: boolean;
            reason: string;
            log: {
                message: string;
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
                failureReason: string | null;
                providerMessageId: string | null;
                sentAt: Date | null;
                idempotencyKey: string;
                clientId: string | null;
                appointmentId: string | null;
                invoiceId: string | null;
                recipientPhone: string;
                automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
                scheduledFor: Date | null;
            };
        } | {
            alreadySent: boolean;
            skipped: boolean;
            reason: any;
            log: {
                status: any;
            };
        })[];
    } | {
        processedCount: number;
        sentCount: number;
        skippedCount: number;
        details?: undefined;
    }>;
    /**
     * 7. Daily Close Summary to Manager / Boss
     * - Uses Africa/Douala calendar date by default.
     * - Enforces DB-backed idempotency so at most ONE successful automated report is sent per businessDate.
     * - Allows explicit manual Manager resend when `input.forceResend === true`.
     */
    triggerDailyCloseBoss(input: DailyCloseTriggerInput, authUser: AuthContextUser): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    }>;
    /**
     * 8. Instant Appointment Confirmation — triggered immediately when appointment is created.
     * Uses the Meta-approved 'appointment_reminder' template to send confirmation.
     */
    triggerAppointmentConfirmation(appointmentId: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    } | {
        alreadySent: boolean;
        log: null;
        error: string;
    }>;
    /**
     * 8b. Staff Appointment Alert — triggered when appointment is booked.
     * Sends instant notification to the assigned Barber / Technician via WhatsApp.
     */
    triggerStaffAppointmentAlert(appointmentId: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    } | {
        alreadySent: boolean;
        log: null;
        error: string;
    }>;
    /**
     * 8c. Appointment Rescheduled Trigger (template-guarded until appointment_rescheduled is approved on Meta)
     */
    triggerAppointmentRescheduled(appointmentId: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    } | {
        alreadySent: boolean;
        log: null;
        skipped: boolean;
    }>;
    /**
     * 8d. Appointment Cancelled Trigger (template-guarded until appointment_cancelled is approved on Meta)
     */
    triggerAppointmentCancelled(appointmentId: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    } | {
        alreadySent: boolean;
        log: null;
        skipped: boolean;
    }>;
    /**
     * 9. Instant New Client Welcome — triggered automatically when a new client is added to the system.
     */
    triggerClientWelcome(clientId: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    } | {
        alreadySent: boolean;
        log: null;
        error: string;
    }>;
    /**
     * Win-Back message sent when a Regular client downgrades to Prospect
     */
    triggerWinBack(clientId: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    } | {
        alreadySent: boolean;
        log: null;
        error: string;
    }>;
    /**
     * VIP Exclusive offer/welcome sent when client attains VIP status
     */
    triggerVipWelcome(clientId: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    } | {
        alreadySent: boolean;
        log: null;
        error: string;
    }>;
    /**
     * Post-first-visit welcome sent when a PROSPECT becomes a NEW client
     */
    triggerNewClientWelcome(clientId: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    } | {
        alreadySent: boolean;
        log: null;
        error: string;
    }>;
    /**
     * Second-visit encouragement offer sent to NEW clients after waiting threshold (default 7 days)
     */
    triggerNewClientSecondOffer(clientId: string): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    } | {
        alreadySent: boolean;
        log: null;
        error: string;
    }>;
    /**
     * Batch processor for NEW_CLIENT_SECOND_OFFER:
     * Sends once per eligible NEW client whose first visit occurred >= timing days ago (default 7d)
     * and within the 30-day NEW window, provided they have not booked a follow-up appointment.
     */
    processNewClientSecondOffers(targetClientId?: string): Promise<{
        processedCount: number;
        sentCount: number;
        skippedCount: number;
        reason: string;
    } | {
        processedCount: number;
        sentCount: number;
        skippedCount: number;
        reason?: undefined;
    }>;
    /**
     * 10. Custom / Direct templated dispatch
     */
    sendCustomMessage(input: SendCustomMessageInput): Promise<{
        alreadySent: boolean;
        log: {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        };
    }>;
    /**
     * Message Logs query with filters and pagination
     */
    getMessageLogs(query: MessageLogsQueryFilter): Promise<{
        logs: ({
            client: {
                id: string;
                phone: string;
                name: string;
            } | null;
            appointment: {
                id: string;
                appointmentDate: Date;
                appointmentTime: string;
                serviceSummary: string | null;
            } | null;
            invoice: {
                id: string;
                invoiceNumber: string;
                total: import("@prisma/client/runtime/library").Decimal;
            } | null;
        } & {
            message: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
            failureReason: string | null;
            providerMessageId: string | null;
            sentAt: Date | null;
            idempotencyKey: string;
            clientId: string | null;
            appointmentId: string | null;
            invoiceId: string | null;
            recipientPhone: string;
            automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
            scheduledFor: Date | null;
        })[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    /**
     * Purge old WhatsApp message logs
     * @param daysThreshold Number of days (default 30)
     */
    purgeOldMessageLogs(daysThreshold?: number): Promise<{
        deletedCount: number;
        cutoffDate: Date;
    }>;
    private retentionFilePath;
    getRetentionDays(): number;
    setRetentionDays(days: number): number;
    private bossPhoneFilePath;
    getBossPhoneNumber(): string;
    setBossPhoneNumber(phone: string): Promise<string>;
    /**
     * Retry message (supports FAILED and QUEUED)
     * Intelligently reconstructs Meta template metadata based on automationType
     * to strictly prevent Meta Error 131047 (sending free-form text outside 24h window).
     */
    retryFailedMessage(logId: string): Promise<{
        message: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.WhatsAppMessageStatus;
        failureReason: string | null;
        providerMessageId: string | null;
        sentAt: Date | null;
        idempotencyKey: string;
        clientId: string | null;
        appointmentId: string | null;
        invoiceId: string | null;
        recipientPhone: string;
        automationType: import(".prisma/client").$Enums.WhatsAppAutomationType | null;
        scheduledFor: Date | null;
    }>;
    /**
     * Webhook callback handler from Meta Cloud API
     * Parses entry[].changes[].value.statuses[] structure from Meta
     * Maps Meta statuses: sent→SENT, delivered→DELIVERED, read→DELIVERED, failed→FAILED
     */
    handleWebhook(payload: any): Promise<{
        received: boolean;
        updated: boolean;
        logId?: undefined;
        updatedCount?: undefined;
    } | {
        received: boolean;
        updated: boolean;
        logId: string;
        updatedCount?: undefined;
    } | {
        received: boolean;
        updatedCount: number;
        updated?: undefined;
        logId?: undefined;
    }>;
}
export declare const whatsappService: WhatsAppService;
//# sourceMappingURL=whatsapp.service.d.ts.map