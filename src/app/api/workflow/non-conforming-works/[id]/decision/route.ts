import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { nonConformingWorkDecisionSchema } from "@/lib/validations/workflow-sgq";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

// Avaliação de recorrência: correção pontual encerra o TNC; se requer ação
// corretiva, gera automaticamente uma Ação Corretiva vinculada.
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.nonConformingWork.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Trabalho Não Conforme não encontrado.", 404);
    const data = parseBody(nonConformingWorkDecisionSchema, await request.json());

    const result = await prisma.$transaction(async (tx) => {
      const work = await tx.nonConformingWork.update({
        where: { id: params.id },
        data: {
          authorizedById: data.authorizedById,
          authorizedAt: data.authorizedAt,
          recurrence: data.recurrence,
          status: data.recurrence === "CORRECAO_PONTUAL" ? "ENCERRADO" : "AGUARDANDO_ACAO_CORRETIVA",
          closedAt: data.recurrence === "CORRECAO_PONTUAL" ? new Date() : null,
        },
      });

      let correctiveAction = null;
      if (data.recurrence === "REQUER_ACAO_CORRETIVA") {
        const acCode = await nextYearlyWorkflowCode(tx, "AC", work.year);
        correctiveAction = await tx.correctiveAction.create({
          data: {
            code: acCode,
            year: work.year,
            origin: "TNC",
            openedAt: new Date(),
            description: `Ação Corretiva originada do Trabalho Não Conforme ${work.code}.`,
            nonConformingWorkId: work.id,
            createdById: session.user.id,
          },
        });
      }
      return { work, correctiveAction };
    });

    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "NonConformingWork", entityId: result.work.id, description: `Decisão de retomada registrada para o TNC ${result.work.code} (${data.recurrence}).` });
    if (result.correctiveAction) {
      await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "CorrectiveAction", entityId: result.correctiveAction.id, description: `Ação Corretiva ${result.correctiveAction.code} gerada automaticamente a partir do TNC ${result.work.code}.` });
    }

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
