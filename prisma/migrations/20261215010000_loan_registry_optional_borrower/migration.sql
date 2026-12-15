-- DropForeignKey
ALTER TABLE "LoanRegistry" DROP CONSTRAINT "LoanRegistry_userId_fkey";

-- AlterTable
ALTER TABLE "LoanRegistry" ALTER COLUMN "userId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "LoanRegistry" ADD CONSTRAINT "LoanRegistry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
