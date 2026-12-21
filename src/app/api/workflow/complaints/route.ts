import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { complaintSchema } from "@/lib/validations/workflow-sgq";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const year = request.nextUrl.searchParams.get("year");
    const status = request.nextUrl.searchParams.get("status")?.trim();
    const complaints = await prisma.complaint.findMany({
      where: { ...(year ? { year: Number(year) } : {}), ...(status ? { status: status as never } : {}) },
      include: { client: { select: { corporateName: true, tradeName: true } }, investigator: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ complaints });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(complaintSchema, await request.json());
    const year = data.receivedAt.getFullYear();

    const complaint = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "REC", year);
      return tx.complaint.create({
        data: {
          code,
          year,
          receivedAt: data.receivedAt,
          clientId: data.clientId || null,
          reportNumber: data.reportNumber || null,
          channel: data.channel || null,
          description: data.description,
          createdById: session.user.id,
        },
      });
    });

    await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "Complaint", entityId: complaint.id, description: `Reclamação ${complaint.code} registrada.` });

    return NextResponse.json({ complaint }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
