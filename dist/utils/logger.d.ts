/**
 * OMEGA SPA POS — Logger Utility
 *
 * Simple structured logging utility.
 * Can be replaced with Winston or Pino in production if needed.
 */
export declare const logger: {
    info: (_message: string, _meta?: Record<string, unknown>) => void;
    warn: (_message: string, _meta?: Record<string, unknown>) => void;
    error: (message: string, meta?: Record<string, unknown>) => void;
    debug: (_message: string, _meta?: Record<string, unknown>) => void;
};
//# sourceMappingURL=logger.d.ts.map