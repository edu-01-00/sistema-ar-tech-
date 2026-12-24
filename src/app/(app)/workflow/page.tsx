import { prisma } from "@/lib/prisma";
import { requirePagePermission } from "@/lib/guards";
import { hasPermission, hasAnyPermission } from "@/lib/permissions";
import { PageHeader } from "@/components/ui/PageHeader";
import { WorkflowMainTabs, SgqSubTabs, EquipamentosSubTabs, ProcessoProdutivoSubTabs } from "@/components/workflow/WorkflowNav";
import { QualityDocumentsPanel } from "@/components/workflow/sgq/QualityDocumentsPanel";
import { ExternalDocumentsPanel } from "@/components/workflow/sgq/ExternalDocumentsPanel";
import { AuditsPanel } from "@/components/workflow/sgq/AuditsPanel";
import { ProficiencyPanel } from "@/components/workflow/sgq/ProficiencyPanel";
import { TrainingsPanel } from "@/components/workflow/sgq/TrainingsPanel";
import { SatisfactionSurveysPanel } from "@/components/workflow/sgq/SatisfactionSurveysPanel";
import { ComplaintsPanel } from "@/components/workflow/sgq/ComplaintsPanel";
import { NonConformingWorksPanel } from "@/components/workflow/sgq/NonConformingWorksPanel";
import { CorrectiveActionsPanel } from "@/components/workflow/sgq/CorrectiveActionsPanel";
import { RiskOpportunitiesPanel } from "@/components/workflow/sgq/RiskOpportunitiesPanel";
import { BackupsPanel } from "@/components/workflow/sgq/BackupsPanel";
import { EquipmentsPanel } from "@/components/workflow/equipamentos/EquipmentsPanel";
import { CalibrationsPanel } from "@/components/workflow/equipamentos/CalibrationsPanel";
import { IntermediateVerificationsPanel } from "@/components/workflow/equipamentos/IntermediateVerificationsPanel";
import { MaintenancePanel } from "@/components/workflow/equipamentos/MaintenancePanel";
import { CalibrationProgramPanel } from "@/components/workflow/equipamentos/CalibrationProgramPanel";
import { ServiceOrdersPanel } from "@/components/workflow/processo-produtivo/ServiceOrdersPanel";
import { FieldCollectionsPanel } from "@/components/workflow/processo-produtivo/FieldCollectionsPanel";
import { SamplesPanel } from "@/components/workflow/processo-produtivo/SamplesPanel";
import { ProductionProcessesPanel } from "@/components/workflow/processo-produtivo/ProductionProcessesPanel";

// Para o cabeçalho "Atualizado em ... por ..." de cada seção do SGQ: encontra a
// linha com o updatedAt mais recente entre uma ou mais listas já carregadas.
function latestUpdate(...lists: { updatedAt: Date; updatedBy?: { name: string } | null }[][]) {
  const all = lists.flat();
  if (all.length === 0) return { at: null as Date | null, byName: null as string | null };
  const latest = all.reduce((acc, r) => (r.updatedAt > acc.updatedAt ? r : acc));
  return { at: latest.updatedAt, byName: latest.updatedBy?.name ?? null };
}

export default async function WorkflowPage({ searchParams }: { searchParams: { tab?: string; sub?: string; q?: string } }) {
  const session = await requirePagePermission([
    "workflow_sgq.view",
    "workflow_sgq.manage",
    "workflow_equipamentos.view",
    "workflow_equipamentos.manage",
    "workflow_equipamentos.verify",
    "workflow_processo_produtivo.view",
    "workflow_processo_produtivo.manage",
    "workflow_processo_produtivo.collect",
  ]);
  const canManage = hasPermission(session.user.permissions, "workflow_sgq.manage");
  const canManageEquipamentos = hasPermission(session.user.permissions, "workflow_equipamentos.manage");
  const canRegisterVerification = hasAnyPermission(session.user.permissions, ["workflow_equipamentos.manage", "workflow_equipamentos.verify"]);
  const canManageProcessoProdutivo = hasPermission(session.user.permissions, "workflow_processo_produtivo.manage");
  const canEditProcessoProdutivo = hasAnyPermission(session.user.permissions, ["workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
  const tab = searchParams.tab === "equipamentos" || searchParams.tab === "processo-produtivo" ? searchParams.tab : "sgq";
  const sub = searchParams.sub ?? (tab === "equipamentos" ? "registro" : tab === "processo-produtivo" ? "analise-critica" : "lista-mestra");
  const q = searchParams.q?.trim();

  if (tab === "equipamentos") {
    const equipmentOptions = await prisma.equipment.findMany({ select: { id: true, code: true, name: true }, orderBy: { code: "asc" } });
    const employeeOptions = await prisma.employee.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } });

    return (
      <div>
        <PageHeader title="WorkFlow" description="Gestão da Qualidade, Equipamentos e Processo Produtivo — ISO/IEC 17025." />
        <WorkflowMainTabs active={tab} />
        <EquipamentosSubTabs active={sub} />

        {sub === "registro" && (
          <EquipmentsPanel
            equipments={await prisma.equipment.findMany({
              where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { name: { contains: q, mode: "insensitive" as const } }] } : {},
              orderBy: { code: "asc" },
            })}
            canManage={canManageEquipamentos}
          />
        )}
        {sub === "calibracao" && (
          <CalibrationsPanel
            calibrations={await prisma.equipmentCalibration.findMany({
              where: q
                ? { OR: [{ certificateNumber: { contains: q, mode: "insensitive" as const } }, { equipment: { code: { contains: q, mode: "insensitive" as const } } }] }
                : {},
              include: { equipment: { select: { code: true, name: true } } },
              orderBy: { calibrationDate: "desc" },
            })}
            equipments={equipmentOptions}
            canManage={canManageEquipamentos}
            canOpenTnc={canManage}
          />
        )}
        {sub === "verificacao" && (
          <IntermediateVerificationsPanel
            verifications={await prisma.intermediateVerification.findMany({
              where: q
                ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { equipment: { code: { contains: q, mode: "insensitive" as const } } }] }
                : {},
              include: { equipment: { select: { id: true, code: true, name: true } }, responsible: { select: { name: true } } },
              orderBy: { performedAt: "desc" },
            })}
            equipments={equipmentOptions}
            employees={employeeOptions}
            canRegister={canRegisterVerification}
            canOpenTnc={canManage}
          />
        )}
        {sub === "manutencao" && (
          <MaintenancePanel
            maintenances={await prisma.equipmentMaintenance.findMany({
              where: q
                ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { equipment: { code: { contains: q, mode: "insensitive" as const } } }] }
                : {},
              include: { equipment: { select: { code: true, name: true } } },
              orderBy: { createdAt: "desc" },
            })}
            equipments={equipmentOptions}
            canManage={canManageEquipamentos}
          />
        )}
        {sub === "programa-calibracao" && (
          <CalibrationProgramPanel
            program={(
              await prisma.equipment.findMany({
                include: { calibrations: { orderBy: { calibrationDate: "desc" }, take: 1 } },
                orderBy: { code: "asc" },
              })
            ).map((e) => ({
              id: e.id,
              code: e.code,
              name: e.name,
              location: e.location,
              lastCalibrationAt: e.calibrations[0]?.calibrationDate ?? null,
              nextCalibrationAt: e.nextCalibrationAt,
              status: e.status,
            }))}
            employees={employeeOptions}
            canManage={canManageEquipamentos}
          />
        )}
      </div>
    );
  }

  if (tab === "processo-produtivo") {
    const technicianOptions = await prisma.employee.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } });
    const equipmentOptions = await prisma.equipment.findMany({ select: { id: true, code: true, name: true }, orderBy: { code: "asc" } });

    return (
      <div>
        <PageHeader title="WorkFlow" description="Gestão da Qualidade, Equipamentos e Processo Produtivo — ISO/IEC 17025." />
        <WorkflowMainTabs active={tab} />
        <ProcessoProdutivoSubTabs active={sub} />

        {sub === "analise-critica" && (
          <ServiceOrdersPanel
            serviceOrders={await prisma.serviceOrder.findMany({
              where: q
                ? {
                    OR: [
                      { code: { contains: q, mode: "insensitive" as const } },
                      { proposal: { code: { contains: q, mode: "insensitive" as const } } },
                      { proposal: { client: { corporateName: { contains: q, mode: "insensitive" as const } } } },
                    ],
                  }
                : {},
              include: { proposal: { select: { code: true, client: { select: { corporateName: true, tradeName: true } } } }, analyzedBy: { select: { name: true } } },
              orderBy: [{ status: "asc" }, { createdAt: "desc" }],
            })}
            canManage={canManageProcessoProdutivo}
          />
        )}
        {sub === "coleta" && (
          <FieldCollectionsPanel
            fieldCollections={await prisma.fieldCollection.findMany({
              where: q
                ? {
                    OR: [
                      { code: { contains: q, mode: "insensitive" as const } },
                      { pointLabel: { contains: q, mode: "insensitive" as const } },
                      { serviceOrder: { code: { contains: q, mode: "insensitive" as const } } },
                    ],
                  }
                : {},
              include: {
                serviceOrder: { select: { code: true, matrix: true, proposal: { select: { client: { select: { corporateName: true } } } } } },
                technician: { select: { name: true } },
                samples: { select: { id: true } },
              },
              orderBy: { scheduledAt: "asc" },
            })}
            technicians={technicianOptions}
            equipments={equipmentOptions}
            canEdit={canEditProcessoProdutivo}
          />
        )}
        {sub === "recepcao-amostras" && (
          <SamplesPanel
            samples={await prisma.sample.findMany({
              where: q
                ? {
                    OR: [
                      { code: { contains: q, mode: "insensitive" as const } },
                      { parameterLabel: { contains: q, mode: "insensitive" as const } },
                      { fieldCollection: { code: { contains: q, mode: "insensitive" as const } } },
                    ],
                  }
                : {},
              include: {
                fieldCollection: {
                  select: { code: true, pointLabel: true, serviceOrder: { select: { code: true, proposal: { select: { client: { select: { corporateName: true } } } } } } },
                },
              },
              orderBy: { code: "asc" },
            })}
            canEdit={canEditProcessoProdutivo}
          />
        )}
        {sub === "ensaios-relatorio" && (
          <ProductionProcessesPanel
            productionProcesses={await prisma.productionProcess.findMany({
              where: q
                ? {
                    OR: [
                      { code: { contains: q, mode: "insensitive" as const } },
                      { serviceOrder: { code: { contains: q, mode: "insensitive" as const } } },
                      { serviceOrder: { proposal: { client: { corporateName: { contains: q, mode: "insensitive" as const } } } } },
                    ],
                  }
                : {},
              include: { serviceOrder: { select: { code: true, matrix: true, proposal: { select: { code: true, client: { select: { corporateName: true } } } } } } },
              orderBy: { createdAt: "desc" },
            })}
            canManage={canManageProcessoProdutivo}
            canEdit={canEditProcessoProdutivo}
          />
        )}
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="WorkFlow" description="Gestão da Qualidade, Equipamentos e Processo Produtivo — ISO/IEC 17025." />
      <WorkflowMainTabs active={tab} />

      <SgqSubTabs active={sub} />
          {sub === "lista-mestra" &&
            (await (async () => {
              const documents = await prisma.qualityDocument.findMany({
                where: {
                  ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { code: { contains: q, mode: "insensitive" as const } }] } : {}),
                },
                include: { createdBy: { select: { name: true } }, updatedBy: { select: { name: true } } },
                orderBy: { createdAt: "desc" },
              });
              const { at, byName } = latestUpdate(documents);
              return <QualityDocumentsPanel documents={documents} canManage={canManage} lastUpdatedAt={at} lastUpdatedByName={byName} />;
            })())}
          {sub === "documento-externo" &&
            (await (async () => {
              const documents = await prisma.externalDocument.findMany({
                where: q ? { document: { contains: q, mode: "insensitive" as const } } : {},
                include: { updatedBy: { select: { name: true } } },
                orderBy: { createdAt: "desc" },
              });
              const { at, byName } = latestUpdate(documents);
              return <ExternalDocumentsPanel documents={documents} canManage={canManage} lastUpdatedAt={at} lastUpdatedByName={byName} />;
            })())}
          {sub === "auditorias" &&
            (await (async () => {
              const programs = await prisma.auditProgram.findMany({
                where: q ? { code: { contains: q, mode: "insensitive" as const } } : {},
                include: {
                  leadAuditor: { select: { name: true } },
                  updatedBy: { select: { name: true } },
                  plan: true,
                  report: { include: { approvedBy: { select: { name: true } }, revisions: { include: { approvedBy: { select: { name: true } } }, orderBy: { revision: "asc" } } } },
                },
                orderBy: [{ year: "desc" }, { month: "desc" }],
              });
              const employees = await prisma.employee.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } });
              const { at, byName } = latestUpdate(programs);
              return <AuditsPanel programs={programs} employees={employees} canManage={canManage} lastUpdatedAt={at} lastUpdatedByName={byName} />;
            })())}
          {sub === "proficiencia" &&
            (await (async () => {
              const schedules = await prisma.proficiencySchedule.findMany({ orderBy: [{ year: "desc" }, { testName: "asc" }] });
              const reports = await prisma.proficiencyReport.findMany({
                where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { parameter: { contains: q, mode: "insensitive" as const } }] } : {},
                orderBy: { createdAt: "desc" },
              });
              const { at, byName } = latestUpdate(schedules, reports);
              return <ProficiencyPanel schedules={schedules} reports={reports} canManage={canManage} lastUpdatedAt={at} lastUpdatedByName={byName} />;
            })())}
          {sub === "treinamentos" &&
            (await (async () => {
              const records = await prisma.trainingRecord.findMany({
                where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { employee: { name: { contains: q, mode: "insensitive" as const } } }] } : {},
                include: { employee: { select: { name: true, position: true, sector: true } }, updatedBy: { select: { name: true } } },
                orderBy: { createdAt: "desc" },
              });
              const authorizations = await prisma.personnelAuthorization.findMany({
                include: { employee: { select: { name: true } }, trainingRecord: { select: { code: true } }, updatedBy: { select: { name: true } } },
                orderBy: { createdAt: "desc" },
              });
              const employees = await prisma.employee.findMany({
                where: { active: true },
                select: { id: true, name: true, position: true, sector: true, specificAuthorizations: true },
                orderBy: { name: "asc" },
              });
              const { at, byName } = latestUpdate(records, authorizations);
              return <TrainingsPanel records={records} authorizations={authorizations} employees={employees} canManage={canManage} lastUpdatedAt={at} lastUpdatedByName={byName} />;
            })())}
          {sub === "pesquisa-satisfacao" &&
            (await (async () => {
              const surveys = await prisma.satisfactionSurvey.findMany({
                where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { client: { corporateName: { contains: q, mode: "insensitive" as const } } }] } : {},
                include: { client: { select: { corporateName: true, tradeName: true } }, proposal: { select: { code: true } }, updatedBy: { select: { name: true } } },
                orderBy: { createdAt: "desc" },
              });
              const clients = await prisma.client.findMany({ where: { active: true }, select: { id: true, corporateName: true }, orderBy: { corporateName: "asc" } });
              const { at, byName } = latestUpdate(surveys);
              return <SatisfactionSurveysPanel surveys={surveys} clients={clients} canManage={canManage} lastUpdatedAt={at} lastUpdatedByName={byName} />;
            })())}
          {sub === "reclamacao" &&
            (await (async () => {
              const complaints = await prisma.complaint.findMany({
                where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { client: { corporateName: { contains: q, mode: "insensitive" as const } } }] } : {},
                include: { client: { select: { corporateName: true, tradeName: true } }, investigator: { select: { name: true } }, updatedBy: { select: { name: true } } },
                orderBy: { createdAt: "desc" },
              });
              const clients = await prisma.client.findMany({ where: { active: true }, select: { id: true, corporateName: true }, orderBy: { corporateName: "asc" } });
              const users = await prisma.user.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } });
              const { at, byName } = latestUpdate(complaints);
              return <ComplaintsPanel complaints={complaints} clients={clients} users={users} canManage={canManage} lastUpdatedAt={at} lastUpdatedByName={byName} />;
            })())}
          {sub === "trabalho-nao-conforme" && (
            <NonConformingWorksPanel
              works={await prisma.nonConformingWork.findMany({
                where: q ? { code: { contains: q, mode: "insensitive" as const } } : {},
                include: { authorizedBy: { select: { name: true } } },
                orderBy: { createdAt: "desc" },
              })}
              users={await prisma.user.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } })}
              canManage={canManage}
            />
          )}
          {sub === "acao-corretiva" &&
            (await (async () => {
              const actions = await prisma.correctiveAction.findMany({
                where: q ? { code: { contains: q, mode: "insensitive" as const } } : {},
                include: {
                  nonConformingWork: { select: { code: true } },
                  complaint: { select: { code: true } },
                  proficiencyReport: { select: { code: true } },
                  closedBy: { select: { name: true } },
                  updatedBy: { select: { name: true } },
                },
                orderBy: { createdAt: "desc" },
              });
              const employees = await prisma.employee.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } });
              const { at, byName } = latestUpdate(actions);
              return <CorrectiveActionsPanel actions={actions} employees={employees} canManage={canManage} lastUpdatedAt={at} lastUpdatedByName={byName} />;
            })())}
          {sub === "risco-oportunidades" && (await (async () => {
              const risks = await prisma.riskRecord.findMany({
                where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { event: { contains: q, mode: "insensitive" as const } }, { cause: { contains: q, mode: "insensitive" as const } }] } : {},
                include: { responsible: { select: { name: true } }, updatedBy: { select: { name: true } } },
                orderBy: { createdAt: "asc" },
              });
              const opportunities = await prisma.opportunityRecord.findMany({
                where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { title: { contains: q, mode: "insensitive" as const } }] } : {},
                include: { responsible: { select: { name: true } }, updatedBy: { select: { name: true } } },
                orderBy: { createdAt: "asc" },
              });
              const employees = await prisma.employee.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } });
              const { at, byName } = latestUpdate(risks, opportunities);
              return <RiskOpportunitiesPanel risks={risks} opportunities={opportunities} employees={employees} canManage={canManage} lastUpdatedAt={at} lastUpdatedByName={byName} />;
            })())}
          {sub === "backups" && (
            <BackupsPanel
              logs={await prisma.backupLog.findMany({ include: { triggeredBy: { select: { name: true } }, restorationTests: true }, orderBy: { ranAt: "desc" }, take: 200 })}
              policy={(await prisma.backupPolicy.findFirst()) ?? (await prisma.backupPolicy.create({ data: {} }))}
              canManage={canManage}
            />
          )}
    </div>
  );
}
