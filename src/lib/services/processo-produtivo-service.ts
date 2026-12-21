import type { Prisma } from "@prisma/client";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

type TxClient = Prisma.TransactionClient;

type ServiceOrderWithProposal = {
  id: string;
  matrix: string;
  campaignDurationDays: number;
  scheduledStartDate: Date | null;
  parameterLocals: unknown;
  year: number;
  proposalId: string;
};

// Gera as fichas de coleta (1 por ponto/estação x dia da campanha) e abre o
// Processo Produtivo (Ensaios/Relatório Final) correspondente. Usado tanto na
// aprovação da campanha 1 (Análise Crítica) quanto ao "Liberar Campanha" de
// uma campanha futura (Item 7.3).
export async function releaseServiceOrderCampaign(tx: TxClient, serviceOrder: ServiceOrderWithProposal, userId: string | null) {
  const proposalCollectionPoints = await tx.proposalCollectionPoint.findMany({
    where: { proposalId: serviceOrder.proposalId },
    include: { collectionPoint: true },
  });
  const points = proposalCollectionPoints.map((p) => p.collectionPoint).filter((cp) => cp.matrix === serviceOrder.matrix);
  const pointList: { id: string | null; name: string }[] = points.length > 0 ? points.map((p) => ({ id: p.id, name: p.name })) : [{ id: null, name: "Ponto Único" }];

  const startDate = serviceOrder.scheduledStartDate ? new Date(serviceOrder.scheduledStartDate) : new Date();
  const totalDays = Math.max(1, serviceOrder.campaignDurationDays || 1);

  const fieldCollections = [];
  for (const point of pointList) {
    for (let day = 1; day <= totalDays; day++) {
      const scheduledAt = new Date(startDate);
      scheduledAt.setDate(scheduledAt.getDate() + (day - 1));
      const code = await nextYearlyWorkflowCode(tx, "COL", serviceOrder.year);
      const created = await tx.fieldCollection.create({
        data: {
          code,
          serviceOrderId: serviceOrder.id,
          collectionPointId: point.id,
          pointLabel: point.name,
          dayIndex: day,
          totalDays,
          scheduledAt,
          status: "AGENDADA",
          createdById: userId,
        },
      });
      fieldCollections.push(created);
    }
  }

  const ppCode = await nextYearlyWorkflowCode(tx, "PP", serviceOrder.year);
  const productionProcess = await tx.productionProcess.create({
    data: { code: ppCode, serviceOrderId: serviceOrder.id, createdById: userId },
  });

  return { fieldCollections, productionProcess };
}

// Calcula a data de início de cada campanha subsequente a partir da
// frequência do contrato (Item 7.1 — "Cálculo Automático das Campanhas
// Futuras"), gerando as linhas AGENDADA_FUTURA para a fila de Análise
// Crítica de Pedidos (que são liberadas manualmente, ou automaticamente
// quando a data chega, via botão "Liberar Campanha").
export function nextCampaignStartDate(frequency: string, previousStart: Date): Date {
  const next = new Date(previousStart);
  switch (frequency) {
    case "MENSAL":
      next.setMonth(next.getMonth() + 1);
      break;
    case "TRIMESTRAL":
      next.setMonth(next.getMonth() + 3);
      break;
    case "SEMESTRAL":
      next.setMonth(next.getMonth() + 6);
      break;
    case "ANUAL":
      next.setFullYear(next.getFullYear() + 1);
      break;
    default:
      break;
  }
  return next;
}

const REPLICATES_ATMOSFERICAS = ["A1", "A2", "A3"] as const;

// Recepção de Amostras (Item 7.4): gerada automaticamente ao concluir uma
// Ficha de Campo, apenas para os parâmetros marcados como Local =
// Laboratório. Emissões Atmosféricas gera 3 réplicas + Branco de Campo por
// parâmetro; Qualidade do Ar/Ruído gera 1 amostra por dia da campanha +
// Branco de Campo (gerado 1x, no primeiro dia).
export async function generateSamplesForFieldCollection(
  tx: TxClient,
  fieldCollection: { id: string; dayIndex: number },
  serviceOrder: { matrix: string; parameterLocals: unknown },
  year: number,
) {
  const parameterLocals = (serviceOrder.parameterLocals as Record<string, string> | null) || {};
  const labTestIds = Object.entries(parameterLocals)
    .filter(([, local]) => local === "LABORATORIO")
    .map(([testId]) => testId);
  if (labTestIds.length === 0) return [];

  const tests = await tx.test.findMany({ where: { id: { in: labTestIds } } });
  const created = [];

  for (const test of tests) {
    const destination = test.isSubcontracted ? "SUBCONTRATADA" : "INTERNA";
    const replicateLabels: string[] =
      serviceOrder.matrix === "EMISSOES_ATMOSFERICAS" ? [...REPLICATES_ATMOSFERICAS, "BR"] : fieldCollection.dayIndex === 1 ? [`D${fieldCollection.dayIndex}`, "BR"] : [`D${fieldCollection.dayIndex}`];

    for (const replicateLabel of replicateLabels) {
      const code = await nextYearlyWorkflowCode(tx, "AMO", year);
      const sample = await tx.sample.create({
        data: {
          code,
          fieldCollectionId: fieldCollection.id,
          testId: test.id,
          parameterLabel: test.parameterCode || test.name,
          mediaLabel: serviceOrder.matrix === "EMISSOES_ATMOSFERICAS" ? "Filtro/Acetona" : null,
          replicateLabel,
          destination,
          subcontractedLabName: null,
        },
      });
      created.push(sample);
    }
  }

  return created;
}
