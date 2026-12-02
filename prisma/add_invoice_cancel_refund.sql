-- Phase 2: Manager Invoice Cancellation & Customer Refund Schema Migration (Non-Destructive)

ALTER TABLE `invoice`
  MODIFY COLUMN `status` ENUM('DRAFT','PENDING_PAYMENT','PAID','CANCELLED','PARTIALLY_REFUNDED','REFUNDED') NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN `cancelledAt` DATETIME(3) NULL,
  ADD COLUMN `cancelledById` VARCHAR(191) NULL,
  ADD COLUMN `cancellationReason` TEXT NULL,
  ADD COLUMN `refundedAmount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  ADD INDEX `invoice_cancelledById_idx` (`cancelledById`),
  ADD CONSTRAINT `invoice_cancelledById_fkey` FOREIGN KEY (`cancelledById`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `payment`
  ADD COLUMN `status` ENUM('COMPLETED','PARTIALLY_REFUNDED','REFUNDED','FAILED') NOT NULL DEFAULT 'COMPLETED',
  ADD INDEX `payment_status_idx` (`status`);

CREATE TABLE IF NOT EXISTS `invoicerefund` (
  `id` VARCHAR(191) NOT NULL,
  `invoiceId` VARCHAR(191) NOT NULL,
  `reference` VARCHAR(191) NOT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `refundMethod` ENUM('CASH','MTN_MOMO','ORANGE_MONEY') NOT NULL,
  `refundType` ENUM('MANUAL','GATEWAY') NOT NULL DEFAULT 'MANUAL',
  `status` ENUM('PENDING','COMPLETED','FAILED') NOT NULL DEFAULT 'COMPLETED',
  `reason` TEXT NOT NULL,
  `notes` TEXT NULL,
  `failureReason` TEXT NULL,
  `processedById` VARCHAR(191) NOT NULL,
  `refundedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `invoicerefund_reference_key` (`reference`),
  INDEX `invoicerefund_invoiceId_idx` (`invoiceId`),
  INDEX `invoicerefund_processedById_idx` (`processedById`),
  INDEX `invoicerefund_status_idx` (`status`),
  INDEX `invoicerefund_refundedAt_idx` (`refundedAt`),
  CONSTRAINT `invoicerefund_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `invoice`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `invoicerefund_processedById_fkey` FOREIGN KEY (`processedById`) REFERENCES `user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
