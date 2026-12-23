import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { personnelAuthorizationSchema } from "@/lib/validations/workflow-sgq";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const authorizations = await prisma.personnelAuthorization.findMany({
      where: q ? { employee: { name: { contains: q, mode: "insensitive" as const } } } : {},
      include: { employee: { select: { name: true } }, trainingRecord: { select: { code: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ authorizations });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(personnelAuthorizationSchema, await request.json());
    const authorization = await prisma.personnelAuthorization.create({
      data: {
        employeeId: data.employeeId,
        role: data.role || null,
        education: data.education || null,
        authorizedActivity: data.authorizedActivity,
        authorizedAt: data.authorizedAt || null,
        status: data.status,
        trainingRecordId: data.trainingRecordId || null,
        createdById: session.user.id,
        updatedById: session.user.id,
      },
      include: { employee: { select: { name: true } } },
    });
    await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "PersonnelAuthorization", entityId: authorization.id, description: `Autorização de Pessoal registrada para ${authorization.employee.name}.` });
    return NextResponse.json({ authorization }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
