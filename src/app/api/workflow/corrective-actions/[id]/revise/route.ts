import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";

// Após o encerramento da Ação Corretiva, qualquer alteração exige gerar uma
// nova revisão: a versão atual (como estava no encerramento) é arquivada
// antes de liberar novas edições.
export async function POST(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.correctiveAction.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Ação Corretiva não encontrada.", 404);
    if (existing.status !== "ENCERRADA") throw new ApiError("Só é possível gerar uma revisão de Ações Corretivas encerradas.", 422);

    const [, action] = await prisma.$transaction([
      prisma.correctiveActionRevision.create({
        data: {
          correctiveActionId: existing.id,
          revision: existing.revision,
          snapshot: {
            description: existing.description,
            rootCauseAnalysis: existing.rootCauseAnalysis,
            scopeReview: existing.scopeReview,
            scopeReviewNote: existing.scopeReviewNote,
            actions: existing.actions,
            effectivenessAt: existing.effectivenessAt,
            effectivenessEvidence: existing.effectivenessEvidence,
            effectiveness: existing.effectiveness,
            closedAt: existing.closedAt,
            closedById: existing.closedById,
          },
          createdById: session.user.id,
        },
      }),
      prisma.correctiveAction.update({
        where: { id: existing.id },
        data: { revision: { increment: 1 }, updatedById: session.user.id },
      }),
    ]);

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "CorrectiveAction",
      entityId: action.id,
      description: `Nova revisão (R${String(action.revision).padStart(2, "0")}) gerada para a Ação Corretiva ${action.code} (versão anterior preservada como obsoleta).`,
    });

    return NextResponse.json({ action });
  } catch (error) {
    return handleApiError(error);
  }
}
