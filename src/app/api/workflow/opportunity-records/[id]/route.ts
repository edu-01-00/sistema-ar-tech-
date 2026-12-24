import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { opportunityRecordSchema } from "@/lib/validations/workflow-sgq";
import { opportunityPriority } from "@/lib/format";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.opportunityRecord.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Oportunidade não encontrada.", 404);
    const data = parseBody(opportunityRecordSchema, await request.json());
    const score = data.technicalViability + data.financialViability + data.sgImpact;

    const opportunity = await prisma.opportunityRecord.update({
      where: { id: params.id },
      data: {
        title: data.title,
        expectedGain: data.expectedGain || null,
        implementationPlan: data.implementationPlan || null,
        actionPlanDetail: data.actionPlanDetail || null,
        technicalViability: data.technicalViability,
        financialViability: data.financialViability,
        sgImpact: data.sgImpact,
        score,
        priority: opportunityPriority(score),
        responsibleId: data.responsibleId || null,
        status: data.status || "NAO_INICIADO",
        updatedById: session.user.id,
      },
    });

    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "OpportunityRecord", entityId: opportunity.id, description: `Oportunidade ${opportunity.code} atualizada.` });

    return NextResponse.json({ opportunity });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.opportunityRecord.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Oportunidade não encontrada.", 404);
    await prisma.opportunityRecord.delete({ where: { id: params.id } });
    await writeAuditLog({ userId: session.user.id, action: "DELETE", entityType: "OpportunityRecord", entityId: existing.id, description: `Oportunidade ${existing.code} removida.` });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
