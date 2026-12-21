-- CreateEnum
CREATE TYPE "EquipmentCategory" AS ENUM ('EQUIPAMENTO', 'PADRAO_REFERENCIA', 'MATERIAL_REFERENCIA_CERTIFICADO', 'SOFTWARE');

-- CreateEnum
CREATE TYPE "EquipmentLocation" AS ENUM ('CAMPO', 'LABORATORIO', 'CAMPO_LABORATORIO');

-- CreateEnum
CREATE TYPE "EquipmentStatus" AS ENUM ('EM_USO', 'APTO', 'EM_MANUTENCAO', 'EM_CALIBRACAO', 'FORA_DE_USO');

-- CreateEnum
CREATE TYPE "CalibrationOpinion" AS ENUM ('APROVADO', 'APROVADO_COM_RESTRICAO', 'REPROVADO_INTERDITAR');

-- CreateEnum
CREATE TYPE "VerificationResult" AS ENUM ('CONFORME', 'NAO_CONFORME');

-- CreateEnum
CREATE TYPE "MaintenanceType" AS ENUM ('PREVENTIVA', 'CORRETIVA');

-- CreateEnum
CREATE TYPE "MaintenanceExecutor" AS ENUM ('INTERNO', 'EMPRESA_TERCEIRIZADA');

-- CreateEnum
CREATE TYPE "MaintenancePostCheck" AS ENUM ('NAO_EXIGE', 'EXIGE_VERIFICACAO_INTERNA', 'EXIGE_NOVA_CALIBRACAO');

-- CreateEnum
CREATE TYPE "MaintenanceStatus" AS ENUM ('PROGRAMADA', 'EM_ANDAMENTO', 'CONCLUIDA', 'ATRASADA');

-- CreateTable
CREATE TABLE "equipments" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "EquipmentCategory" NOT NULL,
    "manufacturer" TEXT,
    "model" TEXT,
    "serialNumber" TEXT,
    "location" "EquipmentLocation" NOT NULL,
    "measuringRange" TEXT,
    "resolution" TEXT,
    "receivedAt" TIMESTAMP(3),
    "manualStorageKey" TEXT,
    "manualFileName" TEXT,
    "manualMimeType" TEXT,
    "procedureReference" TEXT,
    "photoStorageKey" TEXT,
    "photoFileName" TEXT,
    "photoMimeType" TEXT,
    "status" "EquipmentStatus" NOT NULL DEFAULT 'EM_USO',
    "nextCalibrationAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "equipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipment_calibrations" (
    "id" TEXT NOT NULL,
    "equipmentId" TEXT NOT NULL,
    "certificateNumber" TEXT NOT NULL,
    "calibratingLab" TEXT NOT NULL,
    "accreditedRbc" BOOLEAN NOT NULL DEFAULT false,
    "calibrationDate" TIMESTAMP(3) NOT NULL,
    "frequencyMonths" INTEGER NOT NULL,
    "nextCalibrationAt" TIMESTAMP(3) NOT NULL,
    "ema" TEXT,
    "maxErrorFound" TEXT,
    "correctionFactorApplicable" BOOLEAN NOT NULL DEFAULT false,
    "correctionFactorValue" TEXT,
    "certificateStorageKey" TEXT,
    "certificateFileName" TEXT,
    "certificateMimeType" TEXT,
    "opinion" "CalibrationOpinion" NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "equipment_calibrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "intermediate_verifications" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "equipmentId" TEXT NOT NULL,
    "performedAt" TIMESTAMP(3) NOT NULL,
    "standardUsed" TEXT,
    "nominalValue" DOUBLE PRECISION NOT NULL,
    "readValue" DOUBLE PRECISION NOT NULL,
    "difference" DOUBLE PRECISION NOT NULL,
    "acceptanceCriteria" DOUBLE PRECISION NOT NULL,
    "unit" TEXT,
    "result" "VerificationResult" NOT NULL,
    "responsibleId" TEXT,
    "maintenanceId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "intermediate_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipment_maintenances" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "equipmentId" TEXT NOT NULL,
    "type" "MaintenanceType" NOT NULL,
    "scheduledAt" TIMESTAMP(3),
    "performedAt" TIMESTAMP(3),
    "description" TEXT NOT NULL,
    "executor" "MaintenanceExecutor" NOT NULL DEFAULT 'INTERNO',
    "executorName" TEXT,
    "serviceOrderStorageKey" TEXT,
    "serviceOrderFileName" TEXT,
    "serviceOrderMimeType" TEXT,
    "postCheck" "MaintenancePostCheck" NOT NULL DEFAULT 'NAO_EXIGE',
    "status" "MaintenanceStatus" NOT NULL DEFAULT 'PROGRAMADA',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "equipment_maintenances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "calibration_program_reviews" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "opinion" TEXT NOT NULL,
    "reviewerId" TEXT,
    "reviewedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "calibration_program_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "equipments_code_key" ON "equipments"("code");

-- CreateIndex
CREATE UNIQUE INDEX "intermediate_verifications_code_key" ON "intermediate_verifications"("code");

-- CreateIndex
CREATE UNIQUE INDEX "equipment_maintenances_code_key" ON "equipment_maintenances"("code");

-- CreateIndex
CREATE UNIQUE INDEX "calibration_program_reviews_year_key" ON "calibration_program_reviews"("year");

-- AddForeignKey
ALTER TABLE "equipments" ADD CONSTRAINT "equipments_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_calibrations" ADD CONSTRAINT "equipment_calibrations_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "equipments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_calibrations" ADD CONSTRAINT "equipment_calibrations_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediate_verifications" ADD CONSTRAINT "intermediate_verifications_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "equipments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediate_verifications" ADD CONSTRAINT "intermediate_verifications_responsibleId_fkey" FOREIGN KEY ("responsibleId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediate_verifications" ADD CONSTRAINT "intermediate_verifications_maintenanceId_fkey" FOREIGN KEY ("maintenanceId") REFERENCES "equipment_maintenances"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediate_verifications" ADD CONSTRAINT "intermediate_verifications_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_maintenances" ADD CONSTRAINT "equipment_maintenances_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "equipments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_maintenances" ADD CONSTRAINT "equipment_maintenances_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calibration_program_reviews" ADD CONSTRAINT "calibration_program_reviews_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calibration_program_reviews" ADD CONSTRAINT "calibration_program_reviews_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
