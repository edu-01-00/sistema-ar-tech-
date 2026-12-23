import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { complaintEvaluationSchema } from "@/lib/validations/workflow-sgq";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.complaint.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Reclamação não encontrada.", 404);
    const data = parseBody(complaintEvaluationSchema, await request.json());

    const complaint = await prisma.complaint.update({
      where: { id: params.id },
      data: {
        evaluation: data.evaluation,
        evaluationJustification: data.evaluationJustification || null,
        investigatorId: data.investigatorId || null,
        status: "AGUARDANDO_RESPOSTA",
        updatedById: session.user.id,
      },
    });

    await writeAuditLog({ userId: session.user.id, action: "EVALUATE", entityType: "Complaint", entityId: complaint.id, description: `Reclamação ${complaint.code} avaliada como ${data.evaluation}.` });

    return NextResponse.json({ complaint });
  } catch (error) {
    return handleApiError(error);
  }
}
