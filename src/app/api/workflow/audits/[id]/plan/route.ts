import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { auditPlanSchema } from "@/lib/validations/workflow-sgq";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const program = await prisma.auditProgram.findUnique({ where: { id: params.id } });
    if (!program) throw new ApiError("Auditoria não encontrada.", 404);
    const data = parseBody(auditPlanSchema, await request.json());

    const plan = await prisma.auditPlan.upsert({
      where: { auditProgramId: program.id },
      create: {
        auditProgramId: program.id,
        objective: data.objective || null,
        criteria: data.criteria || null,
        auditTeam: data.auditTeam || null,
        schedule: data.schedule ?? [],
        createdById: session.user.id,
      },
      update: {
        objective: data.objective || null,
        criteria: data.criteria || null,
        auditTeam: data.auditTeam || null,
        schedule: data.schedule ?? [],
      },
    });

    await prisma.auditProgram.update({ where: { id: program.id }, data: { updatedById: session.user.id } });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "AuditPlan",
      entityId: plan.id,
      description: `Plano de Auditoria ${program.code} atualizado.`,
    });

    return NextResponse.json({ plan });
  } catch (error) {
    return handleApiError(error);
  }
}
