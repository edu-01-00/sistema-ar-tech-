import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { riskOpportunitySchema } from "@/lib/validations/workflow-sgq";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.riskOpportunity.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Risco/Oportunidade não encontrado.", 404);
    const data = parseBody(riskOpportunitySchema, await request.json());

    const risk = await prisma.riskOpportunity.update({
      where: { id: params.id },
      data: {
        type: data.type,
        area: data.area,
        process: data.process || null,
        description: data.description,
        probability: data.probability,
        impact: data.impact,
        actionPlan: data.actionPlan ?? [],
      },
    });

    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "RiskOpportunity", entityId: risk.id, description: `${risk.code} atualizado.` });

    return NextResponse.json({ risk });
  } catch (error) {
    return handleApiError(error);
  }
}
