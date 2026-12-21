import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { nonConformingWorkSchema } from "@/lib/validations/workflow-sgq";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const year = request.nextUrl.searchParams.get("year");
    const status = request.nextUrl.searchParams.get("status")?.trim();
    const works = await prisma.nonConformingWork.findMany({
      where: { ...(year ? { year: Number(year) } : {}), ...(status ? { status: status as never } : {}) },
      include: { authorizedBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ works });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(nonConformingWorkSchema, await request.json());
    const year = data.identifiedAt.getFullYear();

    const work = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "TNC", year);
      return tx.nonConformingWork.create({
        data: {
          code,
          year,
          identifiedAt: data.identifiedAt,
          sector: data.sector || null,
          origin: data.origin || null,
          affectedReference: data.affectedReference || null,
          description: data.description,
          complaintId: data.complaintId || null,
          createdById: session.user.id,
        },
      });
    });

    await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "NonConformingWork", entityId: work.id, description: `Trabalho Não Conforme ${work.code} registrado.` });

    return NextResponse.json({ work }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
