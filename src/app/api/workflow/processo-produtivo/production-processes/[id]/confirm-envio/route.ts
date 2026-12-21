import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

// Botão [Confirmar Envio] (Item 7.8): registra a Data de Envio, muda o
// status para Entregue e dispara automaticamente a Pesquisa de Satisfação
// (SGQ), puxando Nome do Cliente, Contato e Nº do Relatório/Orçamento.
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_processo_produtivo.manage");
    const productionProcess = await prisma.productionProcess.findUnique({
      where: { id: params.id },
      include: { serviceOrder: { include: { proposal: { select: { id: true, clientId: true } } } } },
    });
    if (!productionProcess) throw new ApiError("Processo Produtivo não encontrado.", 404);
    if (productionProcess.status !== "EMITIDO") throw new ApiError("O Relatório precisa estar Emitido antes de confirmar o envio.", 422);

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.productionProcess.update({
        where: { id: productionProcess.id },
        data: { status: "ENTREGUE", sentToClientAt: new Date() },
      });

      const surveyCode = await nextYearlyWorkflowCode(tx, "PS", new Date().getFullYear());
      const survey = await tx.satisfactionSurvey.create({
        data: {
          code: surveyCode,
          clientId: productionProcess.serviceOrder.proposal.clientId,
          proposalId: productionProcess.serviceOrder.proposal.id,
          createdById: session.user.id,
        },
      });

      return { updated, survey };
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "STATUS_CHANGE",
      entityType: "ProductionProcess",
      entityId: result.updated.id,
      description: `Relatório Final ${result.updated.code} entregue ao cliente. Pesquisa de Satisfação ${result.survey.code} criada automaticamente.`,
    });

    return NextResponse.json({ productionProcess: result.updated, survey: result.survey });
  } catch (error) {
    return handleApiError(error);
  }
}
