import { prisma } from "@/lib/prisma";
import { requirePagePermission } from "@/lib/guards";
import { hasPermission } from "@/lib/permissions";
import { PageHeader } from "@/components/ui/PageHeader";
import { WorkflowMainTabs, SgqSubTabs } from "@/components/workflow/WorkflowNav";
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

export default async function WorkflowPage({ searchParams }: { searchParams: { tab?: string; sub?: string; q?: string } }) {
  const session = await requirePagePermission(["workflow_sgq.view", "workflow_sgq.manage"]);
  const canManage = hasPermission(session.user.permissions, "workflow_sgq.manage");
  const tab = searchParams.tab === "equipamentos" || searchParams.tab === "processo-produtivo" ? searchParams.tab : "sgq";
  const sub = searchParams.sub ?? "lista-mestra";
  const q = searchParams.q?.trim();

  return (
    <div>
      <PageHeader title="WorkFlow" description="Gestão da Qualidade, Equipamentos e Processo Produtivo — ISO/IEC 17025." />
      <WorkflowMainTabs active={tab} />

      {tab !== "sgq" ? (
        <div className="card p-10 text-center">
          <p className="text-sm font-medium text-gray-700">Módulo em construção</p>
          <p className="text-sm text-gray-500 mt-1">
            {tab === "equipamentos" ? "Equipamentos" : "Processo Produtivo"} será implementado nas próximas etapas, após a validação do SGQ.
          </p>
        </div>
      ) : (
        <>
          <SgqSubTabs active={sub} />
          {sub === "lista-mestra" && (
            <QualityDocumentsPanel
              documents={await prisma.qualityDocument.findMany({
                where: {
                  ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { code: { contains: q, mode: "insensitive" as const } }] } : {}),
                },
                include: { createdBy: { select: { name: true } }, updatedBy: { select: { name: true } } },
                orderBy: { createdAt: "desc" },
              })}
              canManage={canManage}
            />
          )}
          {sub === "documento-externo" && (
            <ExternalDocumentsPanel
              documents={await prisma.externalDocument.findMany({
                where: q ? { document: { contains: q, mode: "insensitive" as const } } : {},
                orderBy: { createdAt: "desc" },
              })}
              canManage={canManage}
            />
          )}
          {sub === "auditorias" && (
            <AuditsPanel
              programs={await prisma.auditProgram.findMany({
                where: q ? { code: { contains: q, mode: "insensitive" as const } } : {},
                include: { leadAuditor: { select: { name: true } }, plan: true, report: { include: { approvedBy: { select: { name: true } } } } },
                orderBy: [{ year: "desc" }, { month: "desc" }],
              })}
              employees={await prisma.employee.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } })}
              canManage={canManage}
            />
          )}
          {sub === "proficiencia" && (
            <ProficiencyPanel
              schedules={await prisma.proficiencySchedule.findMany({ orderBy: [{ year: "desc" }, { testName: "asc" }] })}
              reports={await prisma.proficiencyReport.findMany({
                where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { parameter: { contains: q, mode: "insensitive" as const } }] } : {},
                orderBy: { createdAt: "desc" },
              })}
              canManage={canManage}
            />
          )}
          {sub === "treinamentos" && (
            <TrainingsPanel
              records={await prisma.trainingRecord.findMany({
                where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { employee: { name: { contains: q, mode: "insensitive" as const } } }] } : {},
                include: { employee: { select: { name: true, position: true, sector: true } } },
                orderBy: { createdAt: "desc" },
              })}
              authorizations={await prisma.personnelAuthorization.findMany({
                include: { employee: { select: { name: true } }, trainingRecord: { select: { code: true } } },
                orderBy: { createdAt: "desc" },
              })}
              employees={await prisma.employee.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } })}
              canManage={canManage}
            />
          )}
          {sub === "pesquisa-satisfacao" && (
            <SatisfactionSurveysPanel
              surveys={await prisma.satisfactionSurvey.findMany({
                where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { client: { corporateName: { contains: q, mode: "insensitive" as const } } }] } : {},
                include: { client: { select: { corporateName: true, tradeName: true } }, proposal: { select: { code: true } } },
                orderBy: { createdAt: "desc" },
              })}
              clients={await prisma.client.findMany({ where: { active: true }, select: { id: true, corporateName: true }, orderBy: { corporateName: "asc" } })}
              canManage={canManage}
            />
          )}
          {sub === "reclamacao" && (
            <ComplaintsPanel
              complaints={await prisma.complaint.findMany({
                where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { client: { corporateName: { contains: q, mode: "insensitive" as const } } }] } : {},
                include: { client: { select: { corporateName: true, tradeName: true } }, investigator: { select: { name: true } } },
                orderBy: { createdAt: "desc" },
              })}
              clients={await prisma.client.findMany({ where: { active: true }, select: { id: true, corporateName: true }, orderBy: { corporateName: "asc" } })}
              users={await prisma.user.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } })}
              canManage={canManage}
            />
          )}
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
          {sub === "acao-corretiva" && (
            <CorrectiveActionsPanel
              actions={await prisma.correctiveAction.findMany({
                where: q ? { code: { contains: q, mode: "insensitive" as const } } : {},
                include: {
                  nonConformingWork: { select: { code: true } },
                  complaint: { select: { code: true } },
                  proficiencyReport: { select: { code: true } },
                  riskOpportunity: { select: { code: true } },
                },
                orderBy: { createdAt: "desc" },
              })}
              riskOpportunities={await prisma.riskOpportunity.findMany({ select: { id: true, code: true }, orderBy: { code: "desc" } })}
              canManage={canManage}
            />
          )}
          {sub === "risco-oportunidades" && (
            <RiskOpportunitiesPanel
              risks={await prisma.riskOpportunity.findMany({
                where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { description: { contains: q, mode: "insensitive" as const } }] } : {},
                orderBy: { createdAt: "desc" },
              })}
              canManage={canManage}
            />
          )}
          {sub === "backups" && (
            <BackupsPanel
              logs={await prisma.backupLog.findMany({ include: { triggeredBy: { select: { name: true } }, restorationTests: true }, orderBy: { ranAt: "desc" }, take: 200 })}
              policy={(await prisma.backupPolicy.findFirst()) ?? (await prisma.backupPolicy.create({ data: {} }))}
              canManage={canManage}
            />
          )}
        </>
      )}
    </div>
  );
}
