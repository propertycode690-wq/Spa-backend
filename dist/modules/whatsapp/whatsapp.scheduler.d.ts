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
export declare function getDoualaDateString(date?: Date): string;
export interface WeekdayClosingConfig {
    closeTime: string;
    isClosed?: boolean;
}
/**
 * Adds `offsetMinutes` (default +15) to an "HH:mm" closing time and returns cron expression "M H * * DOW".
 */
export declare function buildWeekdayDailyCloseCron(closeTime: string, dayOfWeek: number, offsetMinutes?: number): string | null;
/**
 * Parses verified Monday–Sunday operating hours from DAILY_CLOSE_OPERATING_HOURS_JSON.
 * Never invents or hardcodes missing weekdays: returns null unless all 7 days (0..6) are explicitly configured.
 */
export declare function parseVerifiedDailyCloseSchedule(): Record<number, WeekdayClosingConfig> | null;
/**
 * Converts "HH:mm" (e.g. "10:00", "19:30") into a cron expression ("0 10 * * *", "30 19 * * *")
 */
export declare function timeStringToCron(timeStr: string, defaultHour?: number, defaultMinute?: number): string;
/**
 * Dynamically reschedules an automation job to a new time without server restart.
 */
export declare function rescheduleWhatsAppJob(type: string, newTiming: string): boolean;
/**
 * Initializes all WhatsApp automation cron jobs
 */
export declare function initWhatsAppScheduler(): void;
/**
 * Stops all WhatsApp scheduled cron tasks
 */
export declare function stopWhatsAppScheduler(): void;
//# sourceMappingURL=whatsapp.scheduler.d.ts.map