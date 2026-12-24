/*
  Warnings:

  - You are about to drop the column `riskOpportunityId` on the `corrective_actions` table. All the data in the column will be lost.
  - You are about to drop the `risk_opportunities` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "RiskActionStatus" AS ENUM ('NAO_INICIADO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CONTINUO');

-- CreateEnum
CREATE TYPE "RiskLevel" AS ENUM ('BAIXO', 'MEDIO', 'CRITICO');

-- CreateEnum
CREATE TYPE "RiskEffectivenessResult" AS ENUM ('EFICAZ_MITIGADO', 'PARCIALMENTE_EFICAZ', 'INEFICAZ_RECORRENTE', 'MONITORAMENTO_CONTINUO', 'AINDA_NAO_AVALIADO');

-- CreateEnum
CREATE TYPE "OpportunityStatus" AS ENUM ('NAO_INICIADO', 'EM_ANDAMENTO', 'CONCLUIDO');

-- CreateEnum
CREATE TYPE "OpportunityPriority" AS ENUM ('ALTA', 'MEDIA', 'BAIXA');

-- DropForeignKey
ALTER TABLE "corrective_actions" DROP CONSTRAINT "corrective_actions_riskOpportunityId_fkey";

-- DropForeignKey
ALTER TABLE "risk_opportunities" DROP CONSTRAINT "risk_opportunities_createdById_fkey";

-- AlterTable
ALTER TABLE "corrective_actions" DROP COLUMN "riskOpportunityId";

-- AlterTable
ALTER TABLE "external_documents" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- DropTable
DROP TABLE "risk_opportunities";

-- DropEnum
DROP TYPE "RiskArea";

-- DropEnum
DROP TYPE "RiskOpportunityType";

-- CreateTable
CREATE TABLE "risk_records" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "cause" TEXT,
    "gravity" INTEGER NOT NULL,
    "urgency" INTEGER NOT NULL,
    "tendency" INTEGER NOT NULL,
    "gutTotal" INTEGER NOT NULL,
    "riskLevel" "RiskLevel" NOT NULL,
    "mitigationAction" TEXT,
    "responsibleId" TEXT,
    "deadline" TIMESTAMP(3),
    "status" "RiskActionStatus" NOT NULL DEFAULT 'NAO_INICIADO',
    "effectivenessMethod" TEXT,
    "effectivenessResult" "RiskEffectivenessResult",
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "risk_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "opportunity_records" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "expectedGain" TEXT,
    "implementationPlan" TEXT,
    "actionPlanDetail" TEXT,
    "technicalViability" INTEGER NOT NULL,
    "financialViability" INTEGER NOT NULL,
    "sgImpact" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "priority" "OpportunityPriority" NOT NULL,
    "responsibleId" TEXT,
    "status" "OpportunityStatus" NOT NULL DEFAULT 'NAO_INICIADO',
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "opportunity_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "risk_records_code_key" ON "risk_records"("code");

-- CreateIndex
CREATE UNIQUE INDEX "opportunity_records_code_key" ON "opportunity_records"("code");

-- AddForeignKey
ALTER TABLE "risk_records" ADD CONSTRAINT "risk_records_responsibleId_fkey" FOREIGN KEY ("responsibleId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "risk_records" ADD CONSTRAINT "risk_records_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "risk_records" ADD CONSTRAINT "risk_records_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity_records" ADD CONSTRAINT "opportunity_records_responsibleId_fkey" FOREIGN KEY ("responsibleId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity_records" ADD CONSTRAINT "opportunity_records_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity_records" ADD CONSTRAINT "opportunity_records_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
