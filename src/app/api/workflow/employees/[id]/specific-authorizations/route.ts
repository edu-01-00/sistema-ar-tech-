import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { employeeSpecificAuthorizationsSchema } from "@/lib/validations/workflow-sgq";

// "Outras Autorizações Específicas" (Treinamentos > Autorização de Pessoal): um
// atributo do colaborador, não um registro datado — por isso fica em Employee
// em vez de uma nova linha em PersonnelAuthorization.
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.employee.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Colaborador não encontrado.", 404);
    const data = parseBody(employeeSpecificAuthorizationsSchema, await request.json());

    const employee = await prisma.employee.update({
      where: { id: params.id },
      data: { specificAuthorizations: data.specificAuthorizations ?? [] },
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "Employee",
      entityId: employee.id,
      description: `Outras Autorizações Específicas atualizadas para "${employee.name}".`,
    });

    return NextResponse.json({ employee });
  } catch (error) {
    return handleApiError(error);
  }
}
