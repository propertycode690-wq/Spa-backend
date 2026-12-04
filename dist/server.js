"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Configure Douala, Cameroon (UTC+1) timezone across the entire Node.js runtime (local sync active)
process.env.TZ = 'Africa/Douala';
const app_1 = __importDefault(require("./app"));
const env_1 = require("./config/env");
const database_1 = __importDefault(require("./config/database"));
const mediaCleanup_scheduler_1 = require("./modules/media/mediaCleanup.scheduler");
const whatsapp_scheduler_1 = require("./modules/whatsapp/whatsapp.scheduler");
const social_scheduler_1 = require("./modules/social/social.scheduler");
const clientType_scheduler_1 = require("./modules/clients/clientType.scheduler");
const PORT = env_1.env.PORT;
app_1.default.listen(PORT, async () => {
    console.log(`\n🚀 Backend running on port: ${PORT}`);
    try {
        await database_1.default.$queryRaw `SELECT 1`;
        // Quietly ensure manual/loyalty discount columns exist on `invoice` table (non-destructive)
        try {
            const existingCols = await database_1.default.$queryRawUnsafe("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'invoice'");
            const colSet = new Set(existingCols.map((r) => String(r.COLUMN_NAME).toLowerCase()));
            const requiredCols = [
                { name: 'loyaltyDiscount', ddl: 'ADD COLUMN `loyaltyDiscount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00' },
                { name: 'manualDiscountType', ddl: 'ADD COLUMN `manualDiscountType` VARCHAR(20) NULL' },
                { name: 'manualDiscountValue', ddl: 'ADD COLUMN `manualDiscountValue` DECIMAL(10, 2) NOT NULL DEFAULT 0.00' },
                { name: 'manualDiscountAmount', ddl: 'ADD COLUMN `manualDiscountAmount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00' },
                { name: 'cancelledAt', ddl: 'ADD COLUMN `cancelledAt` DATETIME(3) NULL' },
                { name: 'cancelledById', ddl: 'ADD COLUMN `cancelledById` VARCHAR(191) NULL' },
                { name: 'cancellationReason', ddl: 'ADD COLUMN `cancellationReason` TEXT NULL' },
                { name: 'refundedAmount', ddl: 'ADD COLUMN `refundedAmount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00' },
            ];
            for (const col of requiredCols) {
                if (!colSet.has(col.name.toLowerCase())) {
                    await database_1.default.$executeRawUnsafe(`ALTER TABLE \`invoice\` ${col.ddl}`);
                }
            }
            // Quietly ensure payment.status and invoicerefund table exist (non-destructive)
            const paymentCols = await database_1.default.$queryRawUnsafe("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'payment'");
            const payColSet = new Set(paymentCols.map((r) => String(r.COLUMN_NAME).toLowerCase()));
            if (!payColSet.has('status')) {
                await database_1.default.$executeRawUnsafe("ALTER TABLE `payment` ADD COLUMN `status` ENUM('COMPLETED','PARTIALLY_REFUNDED','REFUNDED','FAILED') NOT NULL DEFAULT 'COMPLETED'");
            }
            await database_1.default.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS \`invoicerefund\` (
          \`id\` VARCHAR(191) NOT NULL,
          \`invoiceId\` VARCHAR(191) NOT NULL,
          \`reference\` VARCHAR(191) NOT NULL,
          \`amount\` DECIMAL(10, 2) NOT NULL,
          \`refundMethod\` ENUM('CASH','MTN_MOMO','ORANGE_MONEY') NOT NULL,
          \`refundType\` ENUM('MANUAL','GATEWAY') NOT NULL DEFAULT 'MANUAL',
          \`status\` ENUM('PENDING','COMPLETED','FAILED') NOT NULL DEFAULT 'COMPLETED',
          \`reason\` TEXT NOT NULL,
          \`notes\` TEXT NULL,
          \`failureReason\` TEXT NULL,
          \`processedById\` VARCHAR(191) NOT NULL,
          \`refundedAt\` DATETIME(3) NULL,
          \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (\`id\`),
          UNIQUE INDEX \`invoicerefund_reference_key\` (\`reference\`),
          INDEX \`invoicerefund_invoiceId_idx\` (\`invoiceId\`),
          INDEX \`invoicerefund_processedById_idx\` (\`processedById\`),
          INDEX \`invoicerefund_status_idx\` (\`status\`),
          INDEX \`invoicerefund_refundedAt_idx\` (\`refundedAt\`)
        ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
      `);
        }
        catch (_) { }
        console.log(`✅ Database connected successfully\n`);
    }
    catch (err) {
        console.error(`❌ Database connection error:`, err?.message || err);
    }
    // Background schedulers initialized quietly
    try {
        (0, mediaCleanup_scheduler_1.initMediaCleanupScheduler)();
    }
    catch (_) { }
    try {
        (0, whatsapp_scheduler_1.initWhatsAppScheduler)();
    }
    catch (_) { }
    try {
        (0, social_scheduler_1.initSocialMediaScheduler)();
    }
    catch (_) { }
    try {
        (0, clientType_scheduler_1.initClientTypeClassificationScheduler)();
    }
    catch (_) { }
});
//# sourceMappingURL=server.js.map