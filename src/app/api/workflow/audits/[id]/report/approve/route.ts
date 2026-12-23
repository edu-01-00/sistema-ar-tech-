import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const program = await prisma.auditProgram.findUnique({ where: { id: params.id }, include: { report: true } });
    if (!program?.report) throw new ApiError("Preencha o relatório de auditoria antes de aprovar.", 422);

    const report = await prisma.auditReport.update({
      where: { id: program.report.id },
      data: { approvedById: session.user.id, approvedAt: new Date() },
    });
    const updatedProgram = await prisma.auditProgram.update({ where: { id: program.id }, data: { status: "REALIZADA", updatedById: session.user.id } });

    await writeAuditLog({
      userId: session.user.id,
      action: "APPROVE",
      entityType: "AuditReport",
      entityId: report.id,
      description: `Relatório de Auditoria ${updatedProgram.code} aprovado.`,
    });

    return NextResponse.json({ report });
  } catch (error) {
    return handleApiError(error);
  }
}
