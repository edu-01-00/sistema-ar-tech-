import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { proficiencyScheduleSchema } from "@/lib/validations/workflow-sgq";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.proficiencySchedule.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Item não encontrado.", 404);
    const data = parseBody(proficiencyScheduleSchema, await request.json());
    const schedule = await prisma.proficiencySchedule.update({
      where: { id: params.id },
      data: { ...data, method: data.method || null, provider: data.provider || null, frequency: data.frequency || null, status: data.status || null },
    });
    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "ProficiencySchedule", entityId: schedule.id, description: `Cronograma de Proficiência "${schedule.testName}" atualizado.` });
    return NextResponse.json({ schedule });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.proficiencySchedule.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Item não encontrado.", 404);
    await prisma.proficiencySchedule.delete({ where: { id: params.id } });
    await writeAuditLog({ userId: session.user.id, action: "DELETE", entityType: "ProficiencySchedule", entityId: existing.id, description: `Cronograma de Proficiência "${existing.testName}" removido.` });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
