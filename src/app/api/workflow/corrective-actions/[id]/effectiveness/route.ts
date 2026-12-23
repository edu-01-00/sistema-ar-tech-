import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { correctiveActionEffectivenessSchema } from "@/lib/validations/workflow-sgq";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.correctiveAction.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Ação Corretiva não encontrada.", 404);
    const data = parseBody(correctiveActionEffectivenessSchema, await request.json());

    const action = await prisma.correctiveAction.update({
      where: { id: params.id },
      data: {
        effectivenessAt: data.effectivenessAt,
        effectivenessEvidence: data.effectivenessEvidence,
        effectiveness: data.effectiveness,
        effectivenessById: session.user.id,
        status: data.effectiveness === "EFICAZ" ? "ENCERRADA" : "AGUARDANDO_VERIFICACAO_EFICACIA",
        closedAt: data.effectiveness === "EFICAZ" ? new Date() : null,
        closedById: data.effectiveness === "EFICAZ" ? session.user.id : null,
        updatedById: session.user.id,
      },
    });

    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "CorrectiveAction", entityId: action.id, description: `Verificação de eficácia registrada para a Ação Corretiva ${action.code} (${data.effectiveness}).` });

    return NextResponse.json({ action });
  } catch (error) {
    return handleApiError(error);
  }
}
