import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { auditProgramSchema } from "@/lib/validations/workflow-sgq";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_sgq.view");
    const program = await prisma.auditProgram.findUnique({
      where: { id: params.id },
      include: { leadAuditor: { select: { name: true } }, plan: true, report: { include: { approvedBy: { select: { name: true } } } } },
    });
    if (!program) throw new ApiError("Auditoria não encontrada.", 404);
    return NextResponse.json({ program });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.auditProgram.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Auditoria não encontrada.", 404);
    const data = parseBody(auditProgramSchema, await request.json());

    const program = await prisma.auditProgram.update({
      where: { id: params.id },
      data: {
        area: data.area,
        type: data.type,
        month: data.month,
        leadAuditorId: data.leadAuditorId || null,
        status: data.status,
      },
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "AuditProgram",
      entityId: program.id,
      description: `Auditoria ${program.code} atualizada.`,
    });

    return NextResponse.json({ program });
  } catch (error) {
    return handleApiError(error);
  }
}
