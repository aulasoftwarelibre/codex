-- AlterEnum
ALTER TYPE "BookState" ADD VALUE 'WITHDRAWN';

-- CreateEnum
CREATE TYPE "WithdrawalReason" AS ENUM ('LOST', 'DAMAGED', 'DONATED', 'OTHER');

-- AlterTable
ALTER TABLE "Book" ADD COLUMN     "withdrawnAt" TIMESTAMPTZ,
ADD COLUMN     "withdrawnNote" TEXT,
ADD COLUMN     "withdrawnReason" "WithdrawalReason";
