-- AlterTable
ALTER TABLE "User" ADD COLUMN     "deletionToken" TEXT,
ADD COLUMN     "deletionTokenExpiry" TIMESTAMP(3),
ADD COLUMN     "resetToken" TEXT,
ADD COLUMN     "resetTokenExpiry" TIMESTAMP(3);
