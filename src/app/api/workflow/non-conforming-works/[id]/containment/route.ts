import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { nonConformingWorkContainmentSchema } from "@/lib/validations/workflow-sgq";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.nonConformingWork.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Trabalho Não Conforme não encontrado.", 404);
    const data = parseBody(nonConformingWorkContainmentSchema, await request.json());

    const work = await prisma.nonConformingWork.update({
      where: { id: params.id },
      data: {
        containmentActions: data.containmentActions,
        hadImpact: data.hadImpact,
        affectedReports: data.affectedReports || null,
        status: "EM_AVALIACAO",
      },
    });

    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "NonConformingWork", entityId: work.id, description: `Contenção imediata registrada para o TNC ${work.code}.` });

    return NextResponse.json({ work });
  } catch (error) {
    return handleApiError(error);
  }
}
