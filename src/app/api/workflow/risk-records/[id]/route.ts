import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { riskRecordSchema } from "@/lib/validations/workflow-sgq";
import { gutRiskLevel } from "@/lib/format";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.riskRecord.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Risco não encontrado.", 404);
    const data = parseBody(riskRecordSchema, await request.json());
    const gutTotal = data.gravity * data.urgency * data.tendency;

    const risk = await prisma.riskRecord.update({
      where: { id: params.id },
      data: {
        event: data.event,
        cause: data.cause || null,
        gravity: data.gravity,
        urgency: data.urgency,
        tendency: data.tendency,
        gutTotal,
        riskLevel: gutRiskLevel(gutTotal),
        mitigationAction: data.mitigationAction || null,
        responsibleId: data.responsibleId || null,
        deadline: data.deadline ? new Date(data.deadline) : null,
        status: data.status || "NAO_INICIADO",
        effectivenessMethod: data.effectivenessMethod || null,
        effectivenessResult: data.effectivenessResult || null,
        updatedById: session.user.id,
      },
    });

    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "RiskRecord", entityId: risk.id, description: `Risco ${risk.code} atualizado.` });

    return NextResponse.json({ risk });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.riskRecord.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Risco não encontrado.", 404);
    await prisma.riskRecord.delete({ where: { id: params.id } });
    await writeAuditLog({ userId: session.user.id, action: "DELETE", entityType: "RiskRecord", entityId: existing.id, description: `Risco ${existing.code} removido.` });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
