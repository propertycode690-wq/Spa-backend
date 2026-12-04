import { MetaErrorCategory } from '../notifications/notification.types';
export interface ApprovedTemplateMeta {
    name: string;
    languages: string[];
    bodyParamCount: number;
    hasDocumentHeader?: boolean;
}
export interface TemplateResolution {
    approved: boolean;
    templateName: string;
    requestedLanguage: string;
    resolvedLanguage: string;
    fallbackUsed: boolean;
    fallbackReason?: string;
    reason?: string;
    expectedBodyParams?: number;
    hasDocumentHeader?: boolean;
}
export interface MetaErrorClassification {
    code?: number | string;
    subcode?: number;
    category: MetaErrorCategory;
    retryable: boolean;
    summary: string;
}
/**
 * Refresh the approved template registry from Meta Graph API (`v21.0/{WABA_ID}/message_templates`).
 * Safe to call repeatedly; debounced by a 15-minute TTL and silently falls back to static verified list on errors.
 */
export declare function refreshApprovedTemplatesFromMeta(force?: boolean): Promise<Record<string, ApprovedTemplateMeta>>;
export declare function getApprovedTemplateCatalog(): Record<string, ApprovedTemplateMeta>;
export declare function setApprovedTemplateCatalogForTest(catalog: Record<string, ApprovedTemplateMeta> | null): void;
export declare function resetApprovedTemplateCatalog(): void;
/**
 * Resolve a Meta template + language against approved WABA entries.
 * - If requestedLanguage (e.g. 'fr') is approved on Meta, uses it directly.
 * - If template exists on Meta in 'en' or 'en_US' (e.g. while 'fr' translations are pending),
 *   falls back to the approved language instead of triggering Meta #132001.
 * - If template does NOT exist on Meta in any language, marks approved=false so callers skip pre-flight.
 */
export declare function resolveMetaTemplate(templateName: string, requestedLanguage?: string): TemplateResolution;
/**
 * Sanitize Meta template text parameters to prevent Meta API Error #131009:
 * - No newlines, carriage returns, or tabs (\r, \n, \t)
 * - No runs of >4 consecutive spaces (collapsed to single space)
 * - No empty string (fallback used when blank)
 * - Bounded length (<= 1000 chars)
 */
export declare function sanitizeTemplateParam(value: unknown, fallback?: string): string;
/**
 * Format stored payment method enums (e.g. CASH, MOMO, ORANGE_MONEY) cleanly for WhatsApp templates.
 */
export declare function formatPaymentMethodLabel(method?: string | null): string;
/**
 * Classify Meta WhatsApp Cloud API errors into actionable categories and retry safety.
 */
export declare function classifyMetaError(code?: number | string, subcode?: number, message?: string, httpStatus?: number): MetaErrorClassification;
/**
 * Determine whether a stored failureReason text represents a permanent failure that should NOT be retried blindly.
 */
export declare function isPermanentFailureReason(failureReason?: string | null): boolean;
//# sourceMappingURL=metaTemplateRegistry.d.ts.map