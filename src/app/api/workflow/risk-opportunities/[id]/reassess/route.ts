import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { riskOpportunityReassessmentSchema } from "@/lib/validations/workflow-sgq";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.riskOpportunity.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Risco/Oportunidade não encontrado.", 404);
    const data = parseBody(riskOpportunityReassessmentSchema, await request.json());

    const risk = await prisma.riskOpportunity.update({
      where: { id: params.id },
      data: { residualProbability: data.residualProbability, residualImpact: data.residualImpact, reassessedAt: new Date() },
    });

    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "RiskOpportunity", entityId: risk.id, description: `Reavaliação residual registrada para ${risk.code}.` });

    return NextResponse.json({ risk });
  } catch (error) {
    return handleApiError(error);
  }
}
