import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { auditProgramSchema } from "@/lib/validations/workflow-sgq";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const year = request.nextUrl.searchParams.get("year");
    const status = request.nextUrl.searchParams.get("status")?.trim();

    const programs = await prisma.auditProgram.findMany({
      where: {
        ...(year ? { year: Number(year) } : {}),
        ...(status ? { status: status as never } : {}),
        ...(q ? { code: { contains: q, mode: "insensitive" as const } } : {}),
      },
      include: { leadAuditor: { select: { name: true } }, plan: true, report: true },
      orderBy: [{ year: "desc" }, { month: "desc" }],
    });
    return NextResponse.json({ programs });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(auditProgramSchema, await request.json());

    const program = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "AUD", data.year);
      return tx.auditProgram.create({
        data: {
          code,
          year: data.year,
          area: data.area,
          type: data.type,
          month: data.month,
          leadAuditorId: data.leadAuditorId || null,
          status: data.status,
          createdById: session.user.id,
        },
      });
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "CREATE",
      entityType: "AuditProgram",
      entityId: program.id,
      description: `Auditoria ${program.code} incluída no Programa Anual de Auditoria.`,
    });

    return NextResponse.json({ program }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
