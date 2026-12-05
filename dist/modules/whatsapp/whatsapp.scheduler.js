"use strict";
/**
 * OMEGA SPA POS — WhatsApp Automation Scheduler
 *
 * Background cron jobs for automated WhatsApp message dispatch.
 * Uses node-cron with Africa/Douala timezone.
 *
 * Jobs:
 *   - Every hour (0 * * * *): Appointment 24h & 2h reminders
 *   - Daily 09:00 (0 9 * * *): Birthday & Anniversary greetings
 *   - Daily 10:00 (0 10 * * *): Rebooking inactive client reminders
 *   - Daily 19:30 (30 19 * * *): Daily Close Boss Summary
 *
 * Automatically initialized during backend startup via server.ts.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDoualaDateString = getDoualaDateString;
exports.buildWeekdayDailyCloseCron = buildWeekdayDailyCloseCron;
exports.parseVerifiedDailyCloseSchedule = parseVerifiedDailyCloseSchedule;
exports.timeStringToCron = timeStringToCron;
exports.rescheduleWhatsAppJob = rescheduleWhatsAppJob;
exports.initWhatsAppScheduler = initWhatsAppScheduler;
exports.stopWhatsAppScheduler = stopWhatsAppScheduler;
const node_cron_1 = __importDefault(require("node-cron"));
const logger_1 = require("../../utils/logger");
const whatsapp_service_1 = require("./whatsapp.service");
const holiday_service_1 = require("./holiday.service");
const database_1 = __importDefault(require("../../config/database"));
const WHATSAPP_TIMEZONE = 'Africa/Douala';
function getDoualaDateString(date = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: WHATSAPP_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(date);
}
/**
 * Adds `offsetMinutes` (default +15) to an "HH:mm" closing time and returns cron expression "M H * * DOW".
 */
function buildWeekdayDailyCloseCron(closeTime, dayOfWeek, offsetMinutes = 15) {
    const match = String(closeTime || '').trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match)
        return null;
    const h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    if (h < 0 || h > 23 || m < 0 || m > 59)
        return null;
    const totalMins = (h * 60 + m + offsetMinutes) % (24 * 60);
    const targetH = Math.floor(totalMins / 60);
    const targetM = totalMins % 60;
    return `${targetM} ${targetH} * * ${dayOfWeek}`;
}
/**
 * Parses verified Monday–Sunday operating hours from DAILY_CLOSE_OPERATING_HOURS_JSON.
 * Never invents or hardcodes missing weekdays: returns null unless all 7 days (0..6) are explicitly configured.
 */
function parseVerifiedDailyCloseSchedule() {
    const raw = process.env.DAILY_CLOSE_OPERATING_HOURS_JSON;
    if (!raw || !raw.trim())
        return null;
    try {
        const parsed = JSON.parse(raw);
        const dayMap = {
            '0': 0, sunday: 0, sun: 0,
            '1': 1, monday: 1, mon: 1,
            '2': 2, tuesday: 2, tue: 2,
            '3': 3, wednesday: 3, wed: 3,
            '4': 4, thursday: 4, thu: 4,
            '5': 5, friday: 5, fri: 5,
            '6': 6, saturday: 6, sat: 6,
        };
        const result = {};
        for (const [k, cfg] of Object.entries(parsed)) {
            const dow = dayMap[String(k).toLowerCase()];
            if (dow === undefined || !cfg)
                continue;
            if (cfg.isClosed) {
                result[dow] = { closeTime: cfg.closeTime || '00:00', isClosed: true };
                continue;
            }
            if (!cfg.closeTime || !buildWeekdayDailyCloseCron(cfg.closeTime, dow, 15)) {
                return null;
            }
            result[dow] = { closeTime: cfg.closeTime, isClosed: false };
        }
        // Require all 7 days (Sunday=0 .. Saturday=6) to be explicitly configured
        for (let dow = 0; dow <= 6; dow++) {
            if (!result[dow])
                return null;
        }
        return result;
    }
    catch {
        return null;
    }
}
const scheduledJobs = [];
const jobRegistry = {};
/**
 * Converts "HH:mm" (e.g. "10:00", "19:30") into a cron expression ("0 10 * * *", "30 19 * * *")
 */
function timeStringToCron(timeStr, defaultHour = 10, defaultMinute = 0) {
    if (!timeStr)
        return `${defaultMinute} ${defaultHour} * * *`;
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match)
        return `${defaultMinute} ${defaultHour} * * *`;
    const hour = Math.min(23, Math.max(0, parseInt(match[1], 10)));
    const minute = Math.min(59, Math.max(0, parseInt(match[2], 10)));
    return `${minute} ${hour} * * *`;
}
/**
 * Creates a guarded cron job that prevents duplicate concurrent runs
 */
function createGuardedJob(name, cronExpression, handler, registryKey) {
    const state = {
        task: null,
        name,
        cronExpression,
        isRunning: false,
        handler,
    };
    state.task = node_cron_1.default.schedule(cronExpression, async () => {
        if (state.isRunning) {
            logger_1.logger.warn(`[WhatsApp Scheduler] ${name}: Previous run still in progress. Skipping.`);
            return;
        }
        state.isRunning = true;
        try {
            logger_1.logger.info(`[WhatsApp Scheduler] ${name}: Starting...`);
            await handler();
            logger_1.logger.info(`[WhatsApp Scheduler] ${name}: Completed successfully.`);
        }
        catch (err) {
            logger_1.logger.error(`[WhatsApp Scheduler] ${name}: Error during execution`, {
                error: err?.message || String(err),
            });
        }
        finally {
            state.isRunning = false;
        }
    }, {
        timezone: WHATSAPP_TIMEZONE,
    });
    scheduledJobs.push(state);
    if (registryKey) {
        jobRegistry[registryKey.toUpperCase()] = state;
    }
    return state;
}
/**
 * Dynamically reschedules an automation job to a new time without server restart.
 */
function rescheduleWhatsAppJob(type, newTiming) {
    const key = type.toUpperCase().replace(/-/g, '_');
    if (key === 'DAILY_CLOSE_BOSS' && !parseVerifiedDailyCloseSchedule()) {
        logger_1.logger.warn('[WhatsApp Scheduler] Ignoring DAILY_CLOSE_BOSS timing until verified Mon–Sun closing hours are configured.');
        return false;
    }
    const job = jobRegistry[key];
    if (!job) {
        logger_1.logger.info(`[WhatsApp Scheduler] Job ${key} not registered for dynamic daily rescheduling (event-driven or relative).`);
        return false;
    }
    const newCron = timeStringToCron(newTiming);
    logger_1.logger.info(`[WhatsApp Scheduler] Rescheduling ${job.name} (${key}) to ${newTiming} -> cron "${newCron}" (${WHATSAPP_TIMEZONE})`);
    try {
        job.task.stop();
    }
    catch (err) {
        logger_1.logger.warn(`[WhatsApp Scheduler] Error stopping task ${job.name}:`, err?.message || err);
    }
    job.cronExpression = newCron;
    job.task = node_cron_1.default.schedule(newCron, async () => {
        if (job.isRunning) {
            logger_1.logger.warn(`[WhatsApp Scheduler] ${job.name}: Previous run still in progress. Skipping.`);
            return;
        }
        job.isRunning = true;
        try {
            logger_1.logger.info(`[WhatsApp Scheduler] ${job.name}: Starting (rescheduled time ${newTiming})...`);
            await job.handler();
            logger_1.logger.info(`[WhatsApp Scheduler] ${job.name}: Completed successfully.`);
        }
        catch (err) {
            logger_1.logger.error(`[WhatsApp Scheduler] ${job.name}: Error during execution`, {
                error: err?.message || String(err),
            });
        }
        finally {
            job.isRunning = false;
        }
    }, { timezone: WHATSAPP_TIMEZONE });
    return true;
}
/**
 * Initializes all WhatsApp automation cron jobs
 */
function initWhatsAppScheduler() {
    if (scheduledJobs.length > 0) {
        logger_1.logger.info('[WhatsApp Scheduler] WhatsApp scheduler already active.');
        return;
    }
    logger_1.logger.info(`[WhatsApp Scheduler] Initializing WhatsApp automation cron jobs (timezone: ${WHATSAPP_TIMEZONE})`);
    // 1. Every hour: Appointment reminders (24h and 2h relative window checks)
    createGuardedJob('Appointment Reminders (24h/2h)', '0 * * * *', async () => {
        const result = await whatsapp_service_1.whatsappService.processScheduledReminders();
        logger_1.logger.info('[WhatsApp Scheduler] Appointment reminders processed', {
            totalScheduled: result.processedCount,
            reminders24hSent: result.reminders24hSent,
            reminders2hSent: result.reminders2hSent,
            skipped: result.skippedCount,
        });
    }, 'APPOINTMENT_REMINDERS');
    // 2. Daily Birthdays & Anniversaries (Default 09:00)
    createGuardedJob('Birthday & Anniversary Greetings', '0 9 * * *', async () => {
        const result = await whatsapp_service_1.whatsappService.processCelebrationReminders();
        logger_1.logger.info('[WhatsApp Scheduler] Celebrations processed', {
            clients: result.processedClients,
            birthdaysSent: result.birthdaysSent,
            anniversariesSent: result.anniversariesSent,
            skipped: result.skippedCount,
        });
    }, 'BIRTHDAY');
    // 3. Daily Rebooking Reminders for Inactive Clients (Default 10:00)
    createGuardedJob('Rebooking Inactive Clients', '0 10 * * *', async () => {
        const result = await whatsapp_service_1.whatsappService.processRebookingReminders();
        logger_1.logger.info('[WhatsApp Scheduler] Rebooking reminders processed', {
            processedCount: result.processedCount,
            sentCount: result.sentCount,
            skippedCount: result.skippedCount,
        });
    }, 'REBOOKING');
    // 4. Daily Close Boss Summary — Scheduled ONLY from verified Mon–Sun operating hours (closing time + 15 min, Africa/Douala)
    // Premature fixed 19:30 schedule is disabled; requires all 7 weekdays (including Saturday) to be configured before auto-firing.
    const weeklySchedule = parseVerifiedDailyCloseSchedule();
    if (!weeklySchedule) {
        logger_1.logger.warn('[WhatsApp Scheduler] Automated Daily Close cron NOT enabled: fixed 19:30 removed and verified Monday–Sunday operating hours (including Saturday) are not yet configured. Set DAILY_CLOSE_OPERATING_HOURS_JSON after confirming hours.');
    }
    else {
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        for (let dow = 0; dow <= 6; dow++) {
            const cfg = weeklySchedule[dow];
            if (!cfg || cfg.isClosed)
                continue;
            const cronExpr = buildWeekdayDailyCloseCron(cfg.closeTime, dow, 15);
            if (!cronExpr)
                continue;
            createGuardedJob(`Daily Close Boss Summary (${dayNames[dow]})`, cronExpr, async () => {
                const todayStr = getDoualaDateString();
                const systemAuthUser = { id: 'system', role: 'MANAGER', email: 'system@omegaspa.com' };
                const bossPhone = whatsapp_service_1.whatsappService.getBossPhoneNumber();
                const result = await whatsapp_service_1.whatsappService.triggerDailyCloseBoss({ businessDate: todayStr, recipientPhone: bossPhone }, systemAuthUser);
                logger_1.logger.info('[WhatsApp Scheduler] Daily close summary processed for Boss', {
                    day: dayNames[dow],
                    businessDate: todayStr,
                    bossPhone,
                    alreadySent: result.alreadySent,
                    logId: result.log?.id,
                });
            }, `DAILY_CLOSE_BOSS_${dow}`);
        }
    }
    // 4b. Daily 10:00 (Africa/Douala): New Client 2nd Visit Offer (7d post first visit)
    createGuardedJob('New Client Second Visit Offer', '0 10 * * *', async () => {
        const result = await whatsapp_service_1.whatsappService.processNewClientSecondOffers();
        logger_1.logger.info('[WhatsApp Scheduler] New Client Second Visit Offers completed', result);
    }, 'NEW_CLIENT_SECOND_OFFER');
    // 5. Daily 00:00 (Midnight): Auto-purge WhatsApp message logs
    createGuardedJob('Auto-Purge Old WhatsApp Logs', '0 0 * * *', async () => {
        const retentionDays = whatsapp_service_1.whatsappService.getRetentionDays();
        const result = await whatsapp_service_1.whatsappService.purgeOldMessageLogs(retentionDays);
        logger_1.logger.info('[WhatsApp Scheduler] Daily auto-purge of old WhatsApp message logs completed', {
            retentionDays,
            deletedCount: result.deletedCount,
            cutoffDate: result.cutoffDate.toISOString(),
        });
    }, 'PURGE_LOGS');
    // 6. Every 5 minutes (Africa/Douala): Holiday & Occasion Greetings Dispatch respecting individual holiday timings
    createGuardedJob('Holiday & Occasion Greetings', '*/5 * * * *', async () => {
        try {
            const now = new Date();
            const doualaStr = new Intl.DateTimeFormat('en-CA', {
                timeZone: WHATSAPP_TIMEZONE,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            }).format(now);
            const doualaTime = new Intl.DateTimeFormat('en-GB', {
                timeZone: WHATSAPP_TIMEZONE,
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
            }).format(now);
            const year = parseInt(doualaStr.split('-')[0], 10);
            const dueHolidays = holiday_service_1.holidayService.getHolidaysDueAt(doualaStr, doualaTime);
            if (dueHolidays.length === 0) {
                return;
            }
            for (const h of dueHolidays) {
                logger_1.logger.info(`[WhatsApp Scheduler] Dispatching greetings for holiday: ${h.name} (${h.code}) at ${h.timing || '09:00'} ${WHATSAPP_TIMEZONE}`);
                const dispatchRes = await holiday_service_1.holidayService.dispatchHolidayGreetings(h.code, year);
                holiday_service_1.holidayService.markHolidaySlotDispatched(doualaStr, h);
                logger_1.logger.info(`[WhatsApp Scheduler] Completed holiday dispatch for ${h.name}:`, dispatchRes);
            }
        }
        catch (err) {
            logger_1.logger.error('[WhatsApp Scheduler] Error during holiday greetings dispatch:', err);
        }
    }, 'HOLIDAY_GREETINGS');
    // Asynchronously load and apply any saved custom timings from the database
    (async () => {
        try {
            const customSettings = await database_1.default.whatsAppAutomation.findMany({
                where: { timing: { not: null } },
            });
            for (const auto of customSettings) {
                if (auto.timing && auto.timing.trim()) {
                    rescheduleWhatsAppJob(auto.type, auto.timing.trim());
                }
            }
        }
        catch (err) {
            logger_1.logger.warn('[WhatsApp Scheduler] Note: Could not query custom timings from DB on startup:', err?.message || err);
        }
    })();
    logger_1.logger.info(`✓ [WhatsApp Scheduler] WhatsApp automation cron jobs registered and running (${WHATSAPP_TIMEZONE})`);
}
/**
 * Stops all WhatsApp scheduled cron tasks
 */
function stopWhatsAppScheduler() {
    for (const job of scheduledJobs) {
        job.task.stop();
        logger_1.logger.info(`[WhatsApp Scheduler] Stopped: ${job.name}`);
    }
    scheduledJobs.length = 0;
    logger_1.logger.info('[WhatsApp Scheduler] All WhatsApp automation cron jobs stopped.');
}
//# sourceMappingURL=whatsapp.scheduler.js.map