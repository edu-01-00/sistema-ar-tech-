-- CreateEnum
CREATE TYPE "QualityDocumentStatus" AS ENUM ('VIGENTE', 'OBSOLETO');

-- CreateEnum
CREATE TYPE "QualityDocumentType" AS ENUM ('MANUAL', 'PROCEDIMENTO', 'INSTRUCAO_TRABALHO', 'FORMULARIO', 'POLITICA', 'OUTRO');

-- CreateEnum
CREATE TYPE "AuditArea" AS ENUM ('COLETA', 'LABORATORIO');

-- CreateEnum
CREATE TYPE "AuditType" AS ENUM ('INTERNA', 'EXTERNA');

-- CreateEnum
CREATE TYPE "AuditProgramStatus" AS ENUM ('PLANEJADA', 'REALIZADA');

-- CreateEnum
CREATE TYPE "AuditFindingResult" AS ENUM ('CONFORME', 'NAO_CONFORME');

-- CreateEnum
CREATE TYPE "ProficiencyEvaluation" AS ENUM ('SATISFATORIO', 'INSATISFATORIO');

-- CreateEnum
CREATE TYPE "PersonnelAuthorizationStatus" AS ENUM ('AUTORIZADO', 'EM_SUPERVISAO');

-- CreateEnum
CREATE TYPE "SatisfactionSurveyStatus" AS ENUM ('PENDENTE_ENVIO', 'AGUARDANDO_RESPOSTA', 'RESPONDIDA');

-- CreateEnum
CREATE TYPE "ComplaintStatus" AS ENUM ('ABERTA', 'EM_INVESTIGACAO', 'AGUARDANDO_RESPOSTA', 'ENCERRADA');

-- CreateEnum
CREATE TYPE "ComplaintEvaluation" AS ENUM ('PROCEDENTE', 'IMPROCEDENTE');

-- CreateEnum
CREATE TYPE "NonConformingWorkStatus" AS ENUM ('ABERTO', 'EM_AVALIACAO', 'AGUARDANDO_ACAO_CORRETIVA', 'ENCERRADO');

-- CreateEnum
CREATE TYPE "NonConformityRecurrence" AS ENUM ('CORRECAO_PONTUAL', 'REQUER_ACAO_CORRETIVA');

-- CreateEnum
CREATE TYPE "CorrectiveActionStatus" AS ENUM ('ABERTA', 'EM_ANALISE', 'EM_EXECUCAO', 'AGUARDANDO_VERIFICACAO_EFICACIA', 'ENCERRADA', 'ATRASADA');

-- CreateEnum
CREATE TYPE "CorrectiveActionOrigin" AS ENUM ('AUDITORIA', 'AVALIACAO_EXTERNA_CGCRE', 'TNC', 'RECLAMACAO', 'ENSAIO_PROFICIENCIA', 'GERENCIA', 'OUTROS');

-- CreateEnum
CREATE TYPE "CorrectiveActionEffectiveness" AS ENUM ('EFICAZ', 'NAO_EFICAZ');

-- CreateEnum
CREATE TYPE "RiskOpportunityType" AS ENUM ('RISCO', 'OPORTUNIDADE');

-- CreateEnum
CREATE TYPE "RiskArea" AS ENUM ('IMPARCIALIDADE', 'COLETA_CAMPO', 'LABORATORIO_FISICO_QUIMICO', 'SISTEMA_GESTAO');

-- CreateEnum
CREATE TYPE "BackupShift" AS ENUM ('AUTOMATICO_12H', 'AUTOMATICO_16H', 'MANUAL');

-- CreateEnum
CREATE TYPE "BackupStatus" AS ENUM ('CONCLUIDO', 'FALHA', 'PENDENTE');

-- CreateEnum
CREATE TYPE "RestorationTestResult" AS ENUM ('INTEGRO', 'FALHA');

-- CreateTable
CREATE TABLE "quality_documents" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "QualityDocumentType" NOT NULL,
    "matrix" "TestMatrix",
    "revision" INTEGER NOT NULL DEFAULT 0,
    "status" "QualityDocumentStatus" NOT NULL DEFAULT 'VIGENTE',
    "content" TEXT,
    "externalLink" TEXT,
    "storageKey" TEXT,
    "fileName" TEXT,
    "mimeType" TEXT,
    "size" INTEGER,
    "vigenciaAt" TIMESTAMP(3),
    "nextRevisionAt" TIMESTAMP(3),
    "controlledCopies" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quality_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quality_document_revisions" (
    "id" TEXT NOT NULL,
    "qualityDocumentId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "content" TEXT,
    "externalLink" TEXT,
    "storageKey" TEXT,
    "fileName" TEXT,
    "mimeType" TEXT,
    "size" INTEGER,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quality_document_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "external_documents" (
    "id" TEXT NOT NULL,
    "document" TEXT NOT NULL,
    "controlledBy" TEXT,
    "registeredAt" TIMESTAMP(3),
    "updated_at_reference" TIMESTAMP(3),
    "returnedAt" TIMESTAMP(3),
    "placeUsed" TEXT,
    "externalLink" TEXT,
    "storageKey" TEXT,
    "fileName" TEXT,
    "mimeType" TEXT,
    "size" INTEGER,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "external_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_programs" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "area" "AuditArea" NOT NULL,
    "type" "AuditType" NOT NULL,
    "month" INTEGER NOT NULL,
    "leadAuditorId" TEXT,
    "status" "AuditProgramStatus" NOT NULL DEFAULT 'PLANEJADA',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "audit_programs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_plans" (
    "id" TEXT NOT NULL,
    "auditProgramId" TEXT NOT NULL,
    "objective" TEXT,
    "criteria" TEXT,
    "auditTeam" TEXT,
    "impartialityStatementKey" TEXT,
    "impartialityFileName" TEXT,
    "impartialityMimeType" TEXT,
    "schedule" JSONB,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "audit_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_reports" (
    "id" TEXT NOT NULL,
    "auditProgramId" TEXT NOT NULL,
    "findings" JSONB,
    "summary" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "audit_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proficiency_schedules" (
    "id" TEXT NOT NULL,
    "matrix" "TestMatrix" NOT NULL,
    "testName" TEXT NOT NULL,
    "method" TEXT,
    "provider" TEXT,
    "accredited" BOOLEAN NOT NULL DEFAULT false,
    "frequency" TEXT,
    "year" INTEGER NOT NULL,
    "status" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "proficiency_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proficiency_reports" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "round" TEXT,
    "provider" TEXT,
    "matrix" "TestMatrix" NOT NULL,
    "parameter" TEXT NOT NULL,
    "method" TEXT,
    "labCode" TEXT,
    "assignedValue" DOUBLE PRECISION,
    "labResult" DOUBLE PRECISION,
    "zScore" DOUBLE PRECISION,
    "enIndex" DOUBLE PRECISION,
    "evaluation" "ProficiencyEvaluation" NOT NULL,
    "action" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "proficiency_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_records" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "trainings" JSONB,
    "supervisions" JSONB,
    "competencyChecklist" JSONB,
    "conclusion" TEXT,
    "signedById" TEXT,
    "signedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personnel_authorizations" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "role" TEXT,
    "education" TEXT,
    "authorizedActivity" TEXT NOT NULL,
    "authorizedAt" TIMESTAMP(3),
    "status" "PersonnelAuthorizationStatus" NOT NULL DEFAULT 'EM_SUPERVISAO',
    "trainingRecordId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "personnel_authorizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "satisfaction_surveys" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "proposalId" TEXT,
    "status" "SatisfactionSurveyStatus" NOT NULL DEFAULT 'PENDENTE_ENVIO',
    "responseToken" TEXT,
    "sentAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "ratingQuality" INTEGER,
    "ratingDeadline" INTEGER,
    "ratingService" INTEGER,
    "ratingReport" INTEGER,
    "comments" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "satisfaction_surveys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaints" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "status" "ComplaintStatus" NOT NULL DEFAULT 'ABERTA',
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "clientId" TEXT,
    "reportNumber" TEXT,
    "channel" TEXT,
    "description" TEXT NOT NULL,
    "acknowledgedAt" TIMESTAMP(3),
    "evaluation" "ComplaintEvaluation",
    "evaluationJustification" TEXT,
    "investigatorId" TEXT,
    "finalOpinion" TEXT,
    "clientResponseKey" TEXT,
    "clientResponseFile" TEXT,
    "satisfactionSurveyId" TEXT,
    "closedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "complaints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "non_conforming_works" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "status" "NonConformingWorkStatus" NOT NULL DEFAULT 'ABERTO',
    "complaintId" TEXT,
    "identifiedAt" TIMESTAMP(3) NOT NULL,
    "sector" TEXT,
    "origin" TEXT,
    "affectedReference" TEXT,
    "description" TEXT NOT NULL,
    "containmentActions" TEXT,
    "hadImpact" BOOLEAN,
    "affectedReports" TEXT,
    "clientNotifiedAt" TIMESTAMP(3),
    "revisedReport" TEXT,
    "proofStorageKey" TEXT,
    "proofFileName" TEXT,
    "authorizedById" TEXT,
    "authorizedAt" TIMESTAMP(3),
    "recurrence" "NonConformityRecurrence",
    "closedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "non_conforming_works_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "corrective_actions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "status" "CorrectiveActionStatus" NOT NULL DEFAULT 'ABERTA',
    "origin" "CorrectiveActionOrigin" NOT NULL,
    "externalReference" TEXT,
    "nonConformingWorkId" TEXT,
    "complaintId" TEXT,
    "proficiencyReportId" TEXT,
    "satisfactionSurveyId" TEXT,
    "openedAt" TIMESTAMP(3) NOT NULL,
    "description" TEXT NOT NULL,
    "rootCauseAnalysis" TEXT,
    "rootCauseModel" TEXT,
    "scopeReview" BOOLEAN,
    "scopeReviewNote" TEXT,
    "actions" JSONB,
    "riskOpportunityId" TEXT,
    "effectivenessAt" TIMESTAMP(3),
    "effectivenessEvidence" TEXT,
    "effectiveness" "CorrectiveActionEffectiveness",
    "effectivenessById" TEXT,
    "closedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "corrective_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "risk_opportunities" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" "RiskOpportunityType" NOT NULL,
    "area" "RiskArea" NOT NULL,
    "process" TEXT,
    "description" TEXT NOT NULL,
    "probability" INTEGER NOT NULL,
    "impact" INTEGER NOT NULL,
    "actionPlan" JSONB,
    "residualProbability" INTEGER,
    "residualImpact" INTEGER,
    "reassessedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "risk_opportunities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "backup_policies" (
    "id" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "time1" TEXT NOT NULL DEFAULT '12:00',
    "time2" TEXT NOT NULL DEFAULT '16:00',
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "backup_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "backup_logs" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "ranAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "shift" "BackupShift" NOT NULL,
    "scope" TEXT,
    "status" "BackupStatus" NOT NULL DEFAULT 'PENDENTE',
    "storageKey" TEXT,
    "fileName" TEXT,
    "errorMessage" TEXT,
    "triggeredById" TEXT,

    CONSTRAINT "backup_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "restoration_tests" (
    "id" TEXT NOT NULL,
    "backupLogId" TEXT NOT NULL,
    "testedAt" TIMESTAMP(3) NOT NULL,
    "result" "RestorationTestResult" NOT NULL,
    "notes" TEXT,
    "responsibleId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "restoration_tests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "quality_documents_code_key" ON "quality_documents"("code");

-- CreateIndex
CREATE INDEX "quality_document_revisions_qualityDocumentId_idx" ON "quality_document_revisions"("qualityDocumentId");

-- CreateIndex
CREATE UNIQUE INDEX "audit_programs_code_key" ON "audit_programs"("code");

-- CreateIndex
CREATE UNIQUE INDEX "audit_plans_auditProgramId_key" ON "audit_plans"("auditProgramId");

-- CreateIndex
CREATE UNIQUE INDEX "audit_reports_auditProgramId_key" ON "audit_reports"("auditProgramId");

-- CreateIndex
CREATE UNIQUE INDEX "proficiency_reports_code_key" ON "proficiency_reports"("code");

-- CreateIndex
CREATE UNIQUE INDEX "training_records_code_key" ON "training_records"("code");

-- CreateIndex
CREATE UNIQUE INDEX "satisfaction_surveys_code_key" ON "satisfaction_surveys"("code");

-- CreateIndex
CREATE UNIQUE INDEX "satisfaction_surveys_responseToken_key" ON "satisfaction_surveys"("responseToken");

-- CreateIndex
CREATE UNIQUE INDEX "complaints_code_key" ON "complaints"("code");

-- CreateIndex
CREATE UNIQUE INDEX "non_conforming_works_code_key" ON "non_conforming_works"("code");

-- CreateIndex
CREATE UNIQUE INDEX "corrective_actions_code_key" ON "corrective_actions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "risk_opportunities_code_key" ON "risk_opportunities"("code");

-- CreateIndex
CREATE UNIQUE INDEX "backup_logs_code_key" ON "backup_logs"("code");

-- AddForeignKey
ALTER TABLE "quality_documents" ADD CONSTRAINT "quality_documents_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quality_documents" ADD CONSTRAINT "quality_documents_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quality_document_revisions" ADD CONSTRAINT "quality_document_revisions_qualityDocumentId_fkey" FOREIGN KEY ("qualityDocumentId") REFERENCES "quality_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quality_document_revisions" ADD CONSTRAINT "quality_document_revisions_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "external_documents" ADD CONSTRAINT "external_documents_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_programs" ADD CONSTRAINT "audit_programs_leadAuditorId_fkey" FOREIGN KEY ("leadAuditorId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_programs" ADD CONSTRAINT "audit_programs_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_plans" ADD CONSTRAINT "audit_plans_auditProgramId_fkey" FOREIGN KEY ("auditProgramId") REFERENCES "audit_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_plans" ADD CONSTRAINT "audit_plans_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_reports" ADD CONSTRAINT "audit_reports_auditProgramId_fkey" FOREIGN KEY ("auditProgramId") REFERENCES "audit_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_reports" ADD CONSTRAINT "audit_reports_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_reports" ADD CONSTRAINT "audit_reports_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proficiency_schedules" ADD CONSTRAINT "proficiency_schedules_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proficiency_reports" ADD CONSTRAINT "proficiency_reports_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_records" ADD CONSTRAINT "training_records_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_records" ADD CONSTRAINT "training_records_signedById_fkey" FOREIGN KEY ("signedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_records" ADD CONSTRAINT "training_records_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personnel_authorizations" ADD CONSTRAINT "personnel_authorizations_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personnel_authorizations" ADD CONSTRAINT "personnel_authorizations_trainingRecordId_fkey" FOREIGN KEY ("trainingRecordId") REFERENCES "training_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personnel_authorizations" ADD CONSTRAINT "personnel_authorizations_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "satisfaction_surveys" ADD CONSTRAINT "satisfaction_surveys_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "satisfaction_surveys" ADD CONSTRAINT "satisfaction_surveys_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "proposals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "satisfaction_surveys" ADD CONSTRAINT "satisfaction_surveys_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_investigatorId_fkey" FOREIGN KEY ("investigatorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_satisfactionSurveyId_fkey" FOREIGN KEY ("satisfactionSurveyId") REFERENCES "satisfaction_surveys"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "non_conforming_works" ADD CONSTRAINT "non_conforming_works_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "complaints"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "non_conforming_works" ADD CONSTRAINT "non_conforming_works_authorizedById_fkey" FOREIGN KEY ("authorizedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "non_conforming_works" ADD CONSTRAINT "non_conforming_works_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corrective_actions" ADD CONSTRAINT "corrective_actions_nonConformingWorkId_fkey" FOREIGN KEY ("nonConformingWorkId") REFERENCES "non_conforming_works"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corrective_actions" ADD CONSTRAINT "corrective_actions_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "complaints"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corrective_actions" ADD CONSTRAINT "corrective_actions_proficiencyReportId_fkey" FOREIGN KEY ("proficiencyReportId") REFERENCES "proficiency_reports"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corrective_actions" ADD CONSTRAINT "corrective_actions_satisfactionSurveyId_fkey" FOREIGN KEY ("satisfactionSurveyId") REFERENCES "satisfaction_surveys"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corrective_actions" ADD CONSTRAINT "corrective_actions_riskOpportunityId_fkey" FOREIGN KEY ("riskOpportunityId") REFERENCES "risk_opportunities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corrective_actions" ADD CONSTRAINT "corrective_actions_effectivenessById_fkey" FOREIGN KEY ("effectivenessById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corrective_actions" ADD CONSTRAINT "corrective_actions_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "risk_opportunities" ADD CONSTRAINT "risk_opportunities_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "backup_policies" ADD CONSTRAINT "backup_policies_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "backup_logs" ADD CONSTRAINT "backup_logs_triggeredById_fkey" FOREIGN KEY ("triggeredById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restoration_tests" ADD CONSTRAINT "restoration_tests_backupLogId_fkey" FOREIGN KEY ("backupLogId") REFERENCES "backup_logs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restoration_tests" ADD CONSTRAINT "restoration_tests_responsibleId_fkey" FOREIGN KEY ("responsibleId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
