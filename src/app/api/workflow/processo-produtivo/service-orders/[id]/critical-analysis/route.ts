import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { serviceOrderCriticalAnalysisSchema } from "@/lib/validations/workflow-processo-produtivo";
import { releaseServiceOrderCampaign, nextCampaignStartDate } from "@/lib/services/processo-produtivo-service";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

// Análise Crítica de Pedidos (Item 7.1): aprova a campanha 1 (liberando-a
// imediatamente para Coleta em Campo) e gera automaticamente as linhas das
// campanhas futuras (status Agendada (Futura)), conforme a frequência do
// contrato.
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_processo_produtivo.manage");
    const data = parseBody(serviceOrderCriticalAnalysisSchema, await request.json());

    const serviceOrder = await prisma.serviceOrder.findUnique({ where: { id: params.id } });
    if (!serviceOrder) throw new ApiError("Ordem de Serviço não encontrada.", 404);
    if (serviceOrder.status !== "AGUARDANDO_ANALISE_CRITICA") {
      throw new ApiError("Esta Ordem de Serviço já foi analisada.", 422);
    }
    if (!data.clientRequirementsOk || !data.teamAndEquipmentOk) {
      throw new ApiError("O checklist obrigatório da Análise Crítica (requisitos do cliente e equipe/equipamentos) deve estar conforme.", 422);
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.serviceOrder.update({
        where: { id: serviceOrder.id },
        data: {
          status: "APROVADA",
          campaignIndex: 1,
          frequency: data.frequency,
          totalCampaigns: data.totalCampaigns,
          campaignDurationDays: data.campaignDurationDays,
          scheduledStartDate: data.scheduledStartDate,
          parameterLocals: data.parameterLocals,
          legislationReference: data.legislationReference || null,
          clientRequirementsOk: data.clientRequirementsOk,
          teamAndEquipmentOk: data.teamAndEquipmentOk,
          hasSubcontracting: data.hasSubcontracting,
          subcontractedLabName: data.subcontractedLabName || null,
          analyzedById: session.user.id,
          analyzedAt: new Date(),
        },
      });

      const { fieldCollections, productionProcess } = await releaseServiceOrderCampaign(tx, updated, session.user.id);

      const futureCampaigns = [];
      if (data.frequency !== "PONTUAL" && data.totalCampaigns > 1) {
        let previousStart = data.scheduledStartDate;
        for (let campaignIndex = 2; campaignIndex <= data.totalCampaigns; campaignIndex++) {
          const scheduledStartDate = nextCampaignStartDate(data.frequency, previousStart);
          const code = await nextYearlyWorkflowCode(tx, "OS", updated.year);
          const future = await tx.serviceOrder.create({
            data: {
              code,
              year: updated.year,
              proposalId: updated.proposalId,
              matrix: updated.matrix,
              status: "AGENDADA_FUTURA",
              campaignIndex,
              totalCampaigns: data.totalCampaigns,
              frequency: data.frequency,
              campaignDurationDays: data.campaignDurationDays,
              scheduledStartDate,
              parameterLocals: data.parameterLocals,
              legislationReference: data.legislationReference || null,
              clientRequirementsOk: data.clientRequirementsOk,
              teamAndEquipmentOk: data.teamAndEquipmentOk,
              hasSubcontracting: data.hasSubcontracting,
              subcontractedLabName: data.subcontractedLabName || null,
              analyzedById: session.user.id,
              analyzedAt: new Date(),
              createdById: session.user.id,
            },
          });
          futureCampaigns.push(future);
          previousStart = scheduledStartDate;
        }
      }

      return { updated, fieldCollections, productionProcess, futureCampaigns };
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "STATUS_CHANGE",
      entityType: "ServiceOrder",
      entityId: result.updated.id,
      description: `Análise Crítica aprovada para ${result.updated.code} — ${result.fieldCollections.length} ficha(s) de coleta e Processo Produtivo ${result.productionProcess.code} gerados. ${result.futureCampaigns.length} campanha(s) futura(s) agendada(s).`,
    });

    return NextResponse.json({ serviceOrder: result.updated, fieldCollections: result.fieldCollections, productionProcess: result.productionProcess, futureCampaigns: result.futureCampaigns });
  } catch (error) {
    return handleApiError(error);
  }
}
