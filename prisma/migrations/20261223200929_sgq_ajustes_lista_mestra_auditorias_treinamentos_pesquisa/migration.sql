/*
  Warnings:

  - The `status` column on the `proficiency_schedules` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `matrix` column on the `quality_documents` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `comments` on the `satisfaction_surveys` table. All the data in the column will be lost.
  - You are about to drop the column `ratingDeadline` on the `satisfaction_surveys` table. All the data in the column will be lost.
  - You are about to drop the column `ratingQuality` on the `satisfaction_surveys` table. All the data in the column will be lost.
  - You are about to drop the column `ratingReport` on the `satisfaction_surveys` table. All the data in the column will be lost.
  - You are about to drop the column `ratingService` on the `satisfaction_surveys` table. All the data in the column will be lost.
  - Added the required column `updatedAt` to the `external_documents` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "DocumentMatrix" AS ENUM ('EMISSOES_ATMOSFERICAS', 'QUALIDADE_AR', 'RUIDO_AMBIENTAL', 'SGQ');

-- CreateEnum
CREATE TYPE "ProficiencyScheduleStatus" AS ENUM ('PLANEJADA', 'EM_EXECUCAO', 'REALIZADO');

-- AlterTable
ALTER TABLE "audit_programs" ADD COLUMN     "updatedById" TEXT;

-- AlterTable
ALTER TABLE "complaints" ADD COLUMN     "updatedById" TEXT;

-- AlterTable
ALTER TABLE "corrective_actions" ADD COLUMN     "closedById" TEXT,
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "updatedById" TEXT;

-- AlterTable
ALTER TABLE "employees" ADD COLUMN     "specificAuthorizations" JSONB;

-- AlterTable
ALTER TABLE "external_documents" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updatedById" TEXT;

-- AlterTable
ALTER TABLE "personnel_authorizations" ADD COLUMN     "updatedById" TEXT;

-- AlterTable
ALTER TABLE "proficiency_reports" ADD COLUMN     "updatedById" TEXT;

-- AlterTable
-- status era texto livre; migra valores existentes para o novo enum (best-effort,
-- com PLANEJADA como padrão para qualquer valor não reconhecido) em vez de descartá-los.
ALTER TABLE "proficiency_schedules" ADD COLUMN "updatedById" TEXT;
ALTER TABLE "proficiency_schedules" ADD COLUMN "status_new" "ProficiencyScheduleStatus";
UPDATE "proficiency_schedules" SET "status_new" = CASE
  WHEN "status" ILIKE 'realizado%' THEN 'REALIZADO'::"ProficiencyScheduleStatus"
  WHEN "status" ILIKE '%execu%' THEN 'EM_EXECUCAO'::"ProficiencyScheduleStatus"
  ELSE 'PLANEJADA'::"ProficiencyScheduleStatus"
END;
ALTER TABLE "proficiency_schedules" DROP COLUMN "status";
ALTER TABLE "proficiency_schedules" RENAME COLUMN "status_new" TO "status";
ALTER TABLE "proficiency_schedules" ALTER COLUMN "status" SET DEFAULT 'PLANEJADA';

-- AlterTable
-- DocumentMatrix reaproveita os mesmos labels de TestMatrix nos 3 valores já
-- existentes, então o cast via texto preserva todos os valores sem perda.
ALTER TABLE "quality_documents" ADD COLUMN "matrix_new" "DocumentMatrix";
UPDATE "quality_documents" SET "matrix_new" = "matrix"::text::"DocumentMatrix";
ALTER TABLE "quality_documents" DROP COLUMN "matrix";
ALTER TABLE "quality_documents" RENAME COLUMN "matrix_new" TO "matrix";

-- AlterTable
-- Os 9 novos campos de resposta não existiam; as respostas de avaliação (1-5)
-- e o comentário livre já coletados são preservados em "responses" sob chaves
-- legadas, em vez de descartados.
ALTER TABLE "satisfaction_surveys" ADD COLUMN     "complaintsText" TEXT,
ADD COLUMN     "responses" JSONB,
ADD COLUMN     "suggestionsText" TEXT,
ADD COLUMN     "updatedById" TEXT;
UPDATE "satisfaction_surveys" SET "responses" = jsonb_strip_nulls(jsonb_build_object(
  'legacyRatingQuality', "ratingQuality",
  'legacyRatingDeadline', "ratingDeadline",
  'legacyRatingService', "ratingService",
  'legacyRatingReport', "ratingReport",
  'legacyComments', "comments"
)) WHERE "ratingQuality" IS NOT NULL OR "ratingDeadline" IS NOT NULL OR "ratingService" IS NOT NULL OR "ratingReport" IS NOT NULL OR "comments" IS NOT NULL;
ALTER TABLE "satisfaction_surveys" DROP COLUMN "comments",
DROP COLUMN "ratingDeadline",
DROP COLUMN "ratingQuality",
DROP COLUMN "ratingReport",
DROP COLUMN "ratingService";

-- AlterTable
ALTER TABLE "training_records" ADD COLUMN     "competencyOpinion" TEXT,
ADD COLUMN     "updatedById" TEXT;

-- CreateTable
CREATE TABLE "audit_report_revisions" (
    "id" TEXT NOT NULL,
    "auditReportId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "findings" JSONB,
    "summary" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_report_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "corrective_action_revisions" (
    "id" TEXT NOT NULL,
    "correctiveActionId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "corrective_action_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "audit_report_revisions_auditReportId_idx" ON "audit_report_revisions"("auditReportId");

-- CreateIndex
CREATE INDEX "corrective_action_revisions_correctiveActionId_idx" ON "corrective_action_revisions"("correctiveActionId");

-- AddForeignKey
ALTER TABLE "external_documents" ADD CONSTRAINT "external_documents_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_programs" ADD CONSTRAINT "audit_programs_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_report_revisions" ADD CONSTRAINT "audit_report_revisions_auditReportId_fkey" FOREIGN KEY ("auditReportId") REFERENCES "audit_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_report_revisions" ADD CONSTRAINT "audit_report_revisions_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_report_revisions" ADD CONSTRAINT "audit_report_revisions_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proficiency_schedules" ADD CONSTRAINT "proficiency_schedules_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proficiency_reports" ADD CONSTRAINT "proficiency_reports_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_records" ADD CONSTRAINT "training_records_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personnel_authorizations" ADD CONSTRAINT "personnel_authorizations_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "satisfaction_surveys" ADD CONSTRAINT "satisfaction_surveys_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corrective_actions" ADD CONSTRAINT "corrective_actions_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corrective_actions" ADD CONSTRAINT "corrective_actions_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corrective_action_revisions" ADD CONSTRAINT "corrective_action_revisions_correctiveActionId_fkey" FOREIGN KEY ("correctiveActionId") REFERENCES "corrective_actions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corrective_action_revisions" ADD CONSTRAINT "corrective_action_revisions_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
