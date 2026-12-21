-- CreateEnum
CREATE TYPE "ServiceOrderStatus" AS ENUM ('AGUARDANDO_ANALISE_CRITICA', 'APROVADA', 'AGENDADA_FUTURA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "ContractFrequency" AS ENUM ('PONTUAL', 'MENSAL', 'TRIMESTRAL', 'SEMESTRAL', 'ANUAL');

-- CreateEnum
CREATE TYPE "FieldCollectionStatus" AS ENUM ('AGENDADA', 'CONCLUIDA');

-- CreateEnum
CREATE TYPE "SampleDestination" AS ENUM ('INTERNA', 'SUBCONTRATADA');

-- CreateEnum
CREATE TYPE "SampleIntegrity" AS ENUM ('INTEGRA', 'ANOMALIA', 'ENVIADA_SUBCONTRATADO');

-- CreateEnum
CREATE TYPE "SampleDisposal" AS ENUM ('GUARDADA', 'DESCARTADA', 'DEVOLVIDA', 'ENVIADA_SUBCONTRATADO');

-- CreateEnum
CREATE TYPE "ProductionProcessStatus" AS ENUM ('EM_ANDAMENTO', 'AGUARDANDO_APROVACAO', 'EMITIDO', 'ENTREGUE');

-- CreateTable
CREATE TABLE "service_orders" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "proposalId" TEXT NOT NULL,
    "matrix" "TestMatrix" NOT NULL,
    "status" "ServiceOrderStatus" NOT NULL DEFAULT 'AGUARDANDO_ANALISE_CRITICA',
    "campaignIndex" INTEGER NOT NULL DEFAULT 1,
    "totalCampaigns" INTEGER NOT NULL DEFAULT 1,
    "frequency" "ContractFrequency" NOT NULL DEFAULT 'PONTUAL',
    "campaignDurationDays" INTEGER NOT NULL DEFAULT 1,
    "scheduledStartDate" TIMESTAMP(3),
    "isSubcontractedPart" BOOLEAN NOT NULL DEFAULT false,
    "subcontractedLabName" TEXT,
    "parentServiceOrderId" TEXT,
    "parameterLocals" JSONB,
    "clientRequirementsOk" BOOLEAN,
    "teamAndEquipmentOk" BOOLEAN,
    "legislationReference" TEXT,
    "hasSubcontracting" BOOLEAN NOT NULL DEFAULT false,
    "analyzedById" TEXT,
    "analyzedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "service_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "field_collections" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "serviceOrderId" TEXT NOT NULL,
    "collectionPointId" TEXT,
    "pointLabel" TEXT NOT NULL,
    "dayIndex" INTEGER NOT NULL DEFAULT 1,
    "totalDays" INTEGER NOT NULL DEFAULT 1,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "performedAt" TIMESTAMP(3),
    "technicianId" TEXT,
    "equipmentIds" JSONB,
    "status" "FieldCollectionStatus" NOT NULL DEFAULT 'AGENDADA',
    "fieldData" JSONB,
    "ringelmannObservations" JSONB,
    "deviations" TEXT,
    "gpsLatitude" TEXT,
    "gpsLongitude" TEXT,
    "fuelType" TEXT,
    "fuelConsumptionRate" TEXT,
    "operationalLoadPercent" TEXT,
    "declarantName" TEXT,
    "declarantRole" TEXT,
    "signatureDataUrl" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "field_collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "samples" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "fieldCollectionId" TEXT NOT NULL,
    "testId" TEXT,
    "parameterLabel" TEXT NOT NULL,
    "mediaLabel" TEXT,
    "replicateLabel" TEXT NOT NULL,
    "destination" "SampleDestination" NOT NULL DEFAULT 'INTERNA',
    "subcontractedLabName" TEXT,
    "receivedAt" TIMESTAMP(3),
    "integrity" "SampleIntegrity",
    "integrityNotes" TEXT,
    "disposal" "SampleDisposal",
    "disposalAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "samples_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "production_processes" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "serviceOrderId" TEXT NOT NULL,
    "status" "ProductionProcessStatus" NOT NULL DEFAULT 'EM_ANDAMENTO',
    "revision" INTEGER NOT NULL DEFAULT 0,
    "resultsData" JSONB,
    "calculationsNotes" TEXT,
    "cqBlankOk" BOOLEAN,
    "cqLeakTestOk" BOOLEAN,
    "cqSpanOk" BOOLEAN,
    "cqAcousticVerificationOk" BOOLEAN,
    "cqDuplicateOk" BOOLEAN,
    "cqNotes" TEXT,
    "conformityDeclaration" TEXT,
    "subcontractedResultsNotes" TEXT,
    "subcontractedReportStorageKey" TEXT,
    "subcontractedReportFileName" TEXT,
    "subcontractedReportMimeType" TEXT,
    "reportStorageKey" TEXT,
    "reportFileName" TEXT,
    "reportMimeType" TEXT,
    "issuedById" TEXT,
    "issuedAt" TIMESTAMP(3),
    "sentToClientAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "production_processes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "service_orders_code_key" ON "service_orders"("code");

-- CreateIndex
CREATE INDEX "service_orders_proposalId_idx" ON "service_orders"("proposalId");

-- CreateIndex
CREATE UNIQUE INDEX "field_collections_code_key" ON "field_collections"("code");

-- CreateIndex
CREATE INDEX "field_collections_serviceOrderId_idx" ON "field_collections"("serviceOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "samples_code_key" ON "samples"("code");

-- CreateIndex
CREATE INDEX "samples_fieldCollectionId_idx" ON "samples"("fieldCollectionId");

-- CreateIndex
CREATE UNIQUE INDEX "production_processes_code_key" ON "production_processes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "production_processes_serviceOrderId_key" ON "production_processes"("serviceOrderId");

-- AddForeignKey
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "proposals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_analyzedById_fkey" FOREIGN KEY ("analyzedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_parentServiceOrderId_fkey" FOREIGN KEY ("parentServiceOrderId") REFERENCES "service_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_collections" ADD CONSTRAINT "field_collections_serviceOrderId_fkey" FOREIGN KEY ("serviceOrderId") REFERENCES "service_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_collections" ADD CONSTRAINT "field_collections_collectionPointId_fkey" FOREIGN KEY ("collectionPointId") REFERENCES "collection_points"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_collections" ADD CONSTRAINT "field_collections_technicianId_fkey" FOREIGN KEY ("technicianId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_collections" ADD CONSTRAINT "field_collections_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "samples" ADD CONSTRAINT "samples_fieldCollectionId_fkey" FOREIGN KEY ("fieldCollectionId") REFERENCES "field_collections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "samples" ADD CONSTRAINT "samples_testId_fkey" FOREIGN KEY ("testId") REFERENCES "tests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_processes" ADD CONSTRAINT "production_processes_serviceOrderId_fkey" FOREIGN KEY ("serviceOrderId") REFERENCES "service_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_processes" ADD CONSTRAINT "production_processes_issuedById_fkey" FOREIGN KEY ("issuedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_processes" ADD CONSTRAINT "production_processes_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
