import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { personnelAuthorizationSchema } from "@/lib/validations/workflow-sgq";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.personnelAuthorization.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Autorização não encontrada.", 404);
    const data = parseBody(personnelAuthorizationSchema, await request.json());
    const authorization = await prisma.personnelAuthorization.update({
      where: { id: params.id },
      data: {
        employeeId: data.employeeId,
        role: data.role || null,
        education: data.education || null,
        authorizedActivity: data.authorizedActivity,
        authorizedAt: data.authorizedAt || null,
        status: data.status,
        trainingRecordId: data.trainingRecordId || null,
        updatedById: session.user.id,
      },
      include: { employee: { select: { name: true } } },
    });
    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "PersonnelAuthorization", entityId: authorization.id, description: `Autorização de Pessoal de ${authorization.employee.name} atualizada.` });
    return NextResponse.json({ authorization });
  } catch (error) {
    return handleApiError(error);
  }
}
