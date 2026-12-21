import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { proficiencyReportSchema } from "@/lib/validations/workflow-sgq";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.proficiencyReport.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Relatório não encontrado.", 404);
    const data = parseBody(proficiencyReportSchema, await request.json());
    const report = await prisma.proficiencyReport.update({
      where: { id: params.id },
      data: {
        round: data.round || null,
        provider: data.provider || null,
        matrix: data.matrix,
        parameter: data.parameter,
        method: data.method || null,
        labCode: data.labCode || null,
        assignedValue: data.assignedValue ?? null,
        labResult: data.labResult ?? null,
        zScore: data.zScore ?? null,
        enIndex: data.enIndex ?? null,
        evaluation: data.evaluation,
        action: data.action || null,
      },
    });
    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "ProficiencyReport", entityId: report.id, description: `Relatório de Ensaio de Proficiência ${report.code} atualizado.` });
    return NextResponse.json({ report });
  } catch (error) {
    return handleApiError(error);
  }
}
