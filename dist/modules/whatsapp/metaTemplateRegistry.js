"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshApprovedTemplatesFromMeta = refreshApprovedTemplatesFromMeta;
exports.getApprovedTemplateCatalog = getApprovedTemplateCatalog;
exports.setApprovedTemplateCatalogForTest = setApprovedTemplateCatalogForTest;
exports.resetApprovedTemplateCatalog = resetApprovedTemplateCatalog;
exports.resolveMetaTemplate = resolveMetaTemplate;
exports.sanitizeTemplateParam = sanitizeTemplateParam;
exports.formatPaymentMethodLabel = formatPaymentMethodLabel;
exports.classifyMetaError = classifyMetaError;
exports.isPermanentFailureReason = isPermanentFailureReason;
/**
 * Verified catalog of APPROVED templates on Omega Spa WABA (1432856358773526).
 * Refreshed dynamically at runtime from Meta Graph API when credentials are present.
 */
const STATIC_APPROVED_TEMPLATES = {
    // Language: en (13)
    omega_holiday_greeting: { name: 'omega_holiday_greeting', languages: ['en'], bodyParamCount: 2 },
    appointment_booking_confirmation: { name: 'appointment_booking_confirmation', languages: ['en'], bodyParamCount: 5 },
    client_welcome: { name: 'client_welcome', languages: ['en'], bodyParamCount: 1 },
    service_feedback_request: { name: 'service_feedback_request', languages: ['en'], bodyParamCount: 5 },
    daily_close_summary: { name: 'daily_close_summary', languages: ['en'], bodyParamCount: 6 },
    appointment_reminder_2h: { name: 'appointment_reminder_2h', languages: ['en'], bodyParamCount: 4 },
    invoice_pdf_receipt: {
        name: 'invoice_pdf_receipt',
        languages: ['en'],
        bodyParamCount: 5,
        hasDocumentHeader: true,
    },
    rebooking_reminder: { name: 'rebooking_reminder', languages: ['en'], bodyParamCount: 3 },
    anniversary_greeting: { name: 'anniversary_greeting', languages: ['en'], bodyParamCount: 1 },
    birthday_greeting: { name: 'birthday_greeting', languages: ['en'], bodyParamCount: 2 },
    service_thank_you: { name: 'service_thank_you', languages: ['en'], bodyParamCount: 4 },
    payment_confirmation_: { name: 'payment_confirmation_', languages: ['en'], bodyParamCount: 5 },
    appointment_reminder: { name: 'appointment_reminder', languages: ['en'], bodyParamCount: 4 },
    // Language: en_US (8)
    staff_appointment_alert: { name: 'staff_appointment_alert', languages: ['en_US'], bodyParamCount: 5 },
    omega_rebooking_reminder: { name: 'omega_rebooking_reminder', languages: ['en_US'], bodyParamCount: 3 },
    omega_birthday_greeting: { name: 'omega_birthday_greeting', languages: ['en_US'], bodyParamCount: 2 },
    omega_anniversary_greeting: { name: 'omega_anniversary_greeting', languages: ['en_US'], bodyParamCount: 1 },
    omega_appointment_reminder: { name: 'omega_appointment_reminder', languages: ['en_US'], bodyParamCount: 4 },
    omega_payment_receipt: { name: 'omega_payment_receipt', languages: ['en_US'], bodyParamCount: 5 },
    omega_service_thank_you: { name: 'omega_service_thank_you', languages: ['en_US'], bodyParamCount: 4 },
    hello_world: { name: 'hello_world', languages: ['en_US'], bodyParamCount: 0 },
};
const CACHE_TTL_MS = 15 * 60 * 1000;
let liveCatalogCache = null;
let lastCacheRefreshAt = 0;
let refreshInFlight = null;
function buildFallbackCatalog() {
    const copy = {};
    for (const [k, v] of Object.entries(STATIC_APPROVED_TEMPLATES)) {
        copy[k] = { ...v, languages: [...v.languages] };
    }
    return copy;
}
/**
 * Refresh the approved template registry from Meta Graph API (`v21.0/{WABA_ID}/message_templates`).
 * Safe to call repeatedly; debounced by a 15-minute TTL and silently falls back to static verified list on errors.
 */
async function refreshApprovedTemplatesFromMeta(force = false) {
    const now = Date.now();
    if (!force && liveCatalogCache && now - lastCacheRefreshAt < CACHE_TTL_MS) {
        return liveCatalogCache;
    }
    if (refreshInFlight) {
        await refreshInFlight;
        return liveCatalogCache || STATIC_APPROVED_TEMPLATES;
    }
    const wabaId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
    const token = process.env.WHATSAPP_API_TOKEN || process.env.WHATSAPP_ACCESS_TOKEN;
    if (!wabaId || !token) {
        return liveCatalogCache || STATIC_APPROVED_TEMPLATES;
    }
    refreshInFlight = (async () => {
        try {
            const url = `https://graph.facebook.com/v21.0/${wabaId}/message_templates?fields=name,language,status,components&limit=100`;
            const res = await fetch(url, {
                headers: { Authorization: `Bearer ${token}` },
                signal: AbortSignal.timeout(8000),
            });
            if (!res.ok) {
                return;
            }
            const json = (await res.json());
            if (!Array.isArray(json.data) || json.data.length === 0) {
                return;
            }
            const nextCatalog = {};
            for (const tpl of json.data) {
                if (tpl.status !== 'APPROVED')
                    continue;
                const existing = nextCatalog[tpl.name];
                const bodyComp = tpl.components?.find((c) => c.type === 'BODY');
                const headerComp = tpl.components?.find((c) => c.type === 'HEADER');
                const paramMatches = bodyComp?.text?.match(/\{\{\d+\}\}/g) || [];
                const uniqueParams = new Set(paramMatches).size;
                const hasDocHeader = headerComp?.format === 'DOCUMENT';
                if (existing) {
                    if (!existing.languages.includes(tpl.language)) {
                        existing.languages.push(tpl.language);
                    }
                    existing.bodyParamCount = Math.max(existing.bodyParamCount, uniqueParams);
                    existing.hasDocumentHeader = Boolean(existing.hasDocumentHeader || hasDocHeader);
                }
                else {
                    nextCatalog[tpl.name] = {
                        name: tpl.name,
                        languages: [tpl.language],
                        bodyParamCount: uniqueParams,
                        ...(hasDocHeader ? { hasDocumentHeader: true } : {}),
                    };
                }
            }
            if (Object.keys(nextCatalog).length > 0) {
                liveCatalogCache = nextCatalog;
                lastCacheRefreshAt = Date.now();
            }
        }
        catch {
            // Non-fatal: keep static/previous cache
        }
        finally {
            refreshInFlight = null;
        }
    })();
    await refreshInFlight;
    return liveCatalogCache || STATIC_APPROVED_TEMPLATES;
}
function getApprovedTemplateCatalog() {
    return liveCatalogCache || STATIC_APPROVED_TEMPLATES;
}
function setApprovedTemplateCatalogForTest(catalog) {
    liveCatalogCache = catalog;
    lastCacheRefreshAt = catalog ? Date.now() : 0;
}
function resetApprovedTemplateCatalog() {
    liveCatalogCache = buildFallbackCatalog();
    lastCacheRefreshAt = 0;
}
/**
 * Resolve a Meta template + language against approved WABA entries.
 * - If requestedLanguage (e.g. 'fr') is approved on Meta, uses it directly.
 * - If template exists on Meta in 'en' or 'en_US' (e.g. while 'fr' translations are pending),
 *   falls back to the approved language instead of triggering Meta #132001.
 * - If template does NOT exist on Meta in any language, marks approved=false so callers skip pre-flight.
 */
function resolveMetaTemplate(templateName, requestedLanguage = 'en') {
    const catalog = getApprovedTemplateCatalog();
    const entry = catalog[templateName];
    const reqLang = (requestedLanguage || 'en').trim();
    if (!entry || entry.languages.length === 0) {
        return {
            approved: false,
            templateName,
            requestedLanguage: reqLang,
            resolvedLanguage: reqLang,
            fallbackUsed: false,
            reason: `Template "${templateName}" is not approved on Meta WABA (would fail with #132001). Submit and approve in Meta Business Manager first.`,
        };
    }
    if (entry.languages.includes(reqLang)) {
        return {
            approved: true,
            templateName,
            requestedLanguage: reqLang,
            resolvedLanguage: reqLang,
            fallbackUsed: false,
            expectedBodyParams: entry.bodyParamCount,
            hasDocumentHeader: entry.hasDocumentHeader,
        };
    }
    // Try normalized language matching (e.g. 'fr_FR' -> 'fr', 'en_US' -> 'en') before falling back to approved 'en'/'en_US'
    const baseLang = reqLang.split(/[-_]/)[0].toLowerCase();
    const baseMatch = entry.languages.find((l) => l.toLowerCase() === baseLang || l.toLowerCase().startsWith(`${baseLang}_`));
    if (baseMatch) {
        return {
            approved: true,
            templateName,
            requestedLanguage: reqLang,
            resolvedLanguage: baseMatch,
            fallbackUsed: baseMatch !== reqLang,
            fallbackReason: `Matched "${reqLang}" to approved Meta locale "${baseMatch}"`,
            expectedBodyParams: entry.bodyParamCount,
            hasDocumentHeader: entry.hasDocumentHeader,
        };
    }
    const fallbackOrder = ['en', 'en_US', entry.languages[0]];
    const resolvedLanguage = fallbackOrder.find((cand) => entry.languages.includes(cand)) || entry.languages[0];
    return {
        approved: true,
        templateName,
        requestedLanguage: reqLang,
        resolvedLanguage,
        fallbackUsed: true,
        fallbackReason: `Requested locale "${reqLang}" for "${templateName}" is not approved on Meta; falling back to approved "${resolvedLanguage}" to prevent #132001.`,
        expectedBodyParams: entry.bodyParamCount,
        hasDocumentHeader: entry.hasDocumentHeader,
    };
}
/**
 * Sanitize Meta template text parameters to prevent Meta API Error #131009:
 * - No newlines, carriage returns, or tabs (\r, \n, \t)
 * - No runs of >4 consecutive spaces (collapsed to single space)
 * - No empty string (fallback used when blank)
 * - Bounded length (<= 1000 chars)
 */
function sanitizeTemplateParam(value, fallback = '-') {
    if (value === null || value === undefined) {
        return fallback;
    }
    const cleaned = String(value)
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .trim();
    if (!cleaned) {
        return fallback;
    }
    return cleaned.length > 1000 ? `${cleaned.slice(0, 997)}...` : cleaned;
}
/**
 * Format stored payment method enums (e.g. CASH, MOMO, ORANGE_MONEY) cleanly for WhatsApp templates.
 */
function formatPaymentMethodLabel(method) {
    const normalized = (method || '').trim().toUpperCase();
    switch (normalized) {
        case 'CASH':
            return 'Cash';
        case 'MOMO':
        case 'MTN_MOMO':
            return 'MTN MoMo';
        case 'ORANGE':
        case 'ORANGE_MONEY':
        case 'OM':
            return 'Orange Money';
        case 'CARD':
        case 'POS':
            return 'Card';
        case 'BANK_TRANSFER':
        case 'TRANSFER':
            return 'Bank Transfer';
        default:
            return sanitizeTemplateParam(method, 'Cash');
    }
}
/**
 * Classify Meta WhatsApp Cloud API errors into actionable categories and retry safety.
 */
function classifyMetaError(code, subcode, message, httpStatus) {
    const numericCode = typeof code === 'string' ? Number(code) : code;
    const msg = (message || '').trim();
    const lower = msg.toLowerCase();
    // Restriction / Platform Term / Policy Enforcement (cannot be bypassed by retries)
    if (numericCode === 10 ||
        numericCode === 200 ||
        numericCode === 368 ||
        numericCode === 131031 ||
        numericCode === 131051 ||
        lower.includes('7.e.i.2') ||
        lower.includes('restricted') ||
        lower.includes('policy violation') ||
        lower.includes('temporarily blocked') ||
        lower.includes('account has been locked')) {
        return {
            code,
            subcode,
            category: 'PERMANENT_RESTRICTION',
            retryable: false,
            summary: `Meta policy/app restriction (${code || httpStatus || 'restricted'}): ${msg || 'App or WABA restricted'}`,
        };
    }
    // Auth / Token / Missing permission
    if (numericCode === 190 || httpStatus === 401 || lower.includes('oauth') || lower.includes('expired') || lower.includes('invalid token')) {
        return {
            code,
            subcode,
            category: 'PERMANENT_AUTH',
            retryable: false,
            summary: `Meta authentication/token error (${code || 190}): ${msg}`,
        };
    }
    // Missing template or unapproved translation (#132001 / #132005 / #132015 / #132016)
    if (numericCode === 132001 ||
        numericCode === 132005 ||
        numericCode === 132015 ||
        numericCode === 132016 ||
        lower.includes('template name does not exist') ||
        lower.includes('translation')) {
        return {
            code,
            subcode,
            category: 'PERMANENT_TEMPLATE',
            retryable: false,
            summary: `Meta template/translation error (${code || 132001}): ${msg}`,
        };
    }
    // Parameter mismatch / invalid parameter / format (#132000 / #132012 / #131009 / #131008)
    if (numericCode === 132000 ||
        numericCode === 132012 ||
        numericCode === 131009 ||
        numericCode === 131008 ||
        lower.includes('parameter value is not valid') ||
        lower.includes('number of parameters')) {
        return {
            code,
            subcode,
            category: 'PERMANENT_PARAM',
            retryable: false,
            summary: `Meta parameter validation error (${code || 131009}): ${msg}`,
        };
    }
    // Recipient-level non-transient errors (not on WhatsApp, opt-out, 24h window closed for freeform)
    if (numericCode === 131026 ||
        numericCode === 131047 ||
        numericCode === 130472 ||
        numericCode === 131049 ||
        numericCode === 131030) {
        return {
            code,
            subcode,
            category: 'PERMANENT_RECIPIENT',
            retryable: false,
            summary: `Meta recipient/delivery policy error (${code}): ${msg}`,
        };
    }
    // Transient rate limit / network / 5xx / 130429 / 131016 / 131048 / 131056
    return {
        code,
        subcode,
        category: 'TRANSIENT',
        retryable: true,
        summary: `Meta transient error (${code || httpStatus || 'NETWORK'}): ${msg || 'Unknown transient failure'}`,
    };
}
/**
 * Determine whether a stored failureReason text represents a permanent failure that should NOT be retried blindly.
 */
function isPermanentFailureReason(failureReason) {
    if (!failureReason)
        return false;
    const lower = failureReason.toLowerCase();
    return (lower.includes('132001') ||
        lower.includes('132000') ||
        lower.includes('132012') ||
        lower.includes('131009') ||
        lower.includes('131026') ||
        lower.includes('131030') ||
        lower.includes('131031') ||
        lower.includes('131047') ||
        lower.includes('131049') ||
        lower.includes('130472') ||
        lower.includes('(190)') ||
        lower.includes('(10)') ||
        lower.includes('(200)') ||
        lower.includes('(368)') ||
        lower.includes('7.e.i.2') ||
        lower.includes('template name does not exist') ||
        lower.includes('not approved on meta waba') ||
        lower.includes('permanent_'));
}
//# sourceMappingURL=metaTemplateRegistry.js.map