"use strict";
/**
 * OMEGA SPA POS — Logger Utility
 *
 * Simple structured logging utility.
 * Can be replaced with Winston or Pino in production if needed.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
exports.logger = {
    info: (_message, _meta) => {
        if (process.env.DEBUG_LOGS === 'true') {
            console.log(`[INFO] ${new Date().toISOString()} — ${_message}`, _meta ? JSON.stringify(_meta) : '');
        }
    },
    warn: (_message, _meta) => {
        if (process.env.DEBUG_LOGS === 'true') {
            console.warn(`[WARN] ${new Date().toISOString()} — ${_message}`, _meta ? JSON.stringify(_meta) : '');
        }
    },
    error: (message, meta) => {
        console.error(`[ERROR] ${new Date().toISOString()} — ${message}`, meta ? JSON.stringify(meta) : '');
    },
    debug: (_message, _meta) => {
        if (process.env.DEBUG_LOGS === 'true') {
            console.debug(`[DEBUG] ${new Date().toISOString()} — ${_message}`, _meta ? JSON.stringify(_meta) : '');
        }
    },
};
//# sourceMappingURL=logger.js.map