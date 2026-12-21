import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { releaseServiceOrderCampaign } from "@/lib/services/processo-produtivo-service";

// Libera uma campanha futura (status Agendada (Futura) -> Aprovada), gerando
// as fichas de coleta e o Processo Produtivo daquela campanha. Pode ser
// usado antecipadamente ou quando a data prevista da campanha chega.
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_processo_produtivo.manage");
    const serviceOrder = await prisma.serviceOrder.findUnique({ where: { id: params.id } });
    if (!serviceOrder) throw new ApiError("Ordem de Serviço não encontrada.", 404);
    if (serviceOrder.status !== "AGENDADA_FUTURA") {
      throw new ApiError("Apenas campanhas futuras (Agendada) podem ser liberadas.", 422);
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.serviceOrder.update({ where: { id: serviceOrder.id }, data: { status: "APROVADA" } });
      const { fieldCollections, productionProcess } = await releaseServiceOrderCampaign(tx, updated, session.user.id);
      return { updated, fieldCollections, productionProcess };
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "STATUS_CHANGE",
      entityType: "ServiceOrder",
      entityId: result.updated.id,
      description: `Campanha ${result.updated.campaignIndex}/${result.updated.totalCampaigns} de ${result.updated.code} liberada — ${result.fieldCollections.length} ficha(s) de coleta geradas.`,
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
