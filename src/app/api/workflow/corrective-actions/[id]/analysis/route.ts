import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { correctiveActionAnalysisSchema } from "@/lib/validations/workflow-sgq";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.correctiveAction.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Ação Corretiva não encontrada.", 404);
    const data = parseBody(correctiveActionAnalysisSchema, await request.json());

    const action = await prisma.correctiveAction.update({
      where: { id: params.id },
      data: {
        rootCauseAnalysis: data.rootCauseAnalysis,
        rootCauseModel: data.rootCauseModel || null,
        scopeReview: data.scopeReview,
        scopeReviewNote: data.scopeReviewNote || null,
        actions: data.actions ?? [],
        riskOpportunityId: data.riskOpportunityId || null,
        status: existing.status === "ABERTA" ? "EM_EXECUCAO" : existing.status,
      },
    });

    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "CorrectiveAction", entityId: action.id, description: `Análise de causa raiz e plano de ação salvos para a Ação Corretiva ${action.code}.` });

    return NextResponse.json({ action });
  } catch (error) {
    return handleApiError(error);
  }
}
