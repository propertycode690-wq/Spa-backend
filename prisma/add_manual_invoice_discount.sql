-- OMEGA SPA POS: Add structured loyalty & manual discount fields to `invoice` table
-- Safe, non-destructive migration (preserves all existing paid invoices and historical records).

ALTER TABLE `invoice`
  ADD COLUMN `loyaltyDiscount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `discount`,
  ADD COLUMN `manualDiscountType` VARCHAR(20) NULL AFTER `loyaltyDiscount`,
  ADD COLUMN `manualDiscountValue` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `manualDiscountType`,
  ADD COLUMN `manualDiscountAmount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `manualDiscountValue`;
