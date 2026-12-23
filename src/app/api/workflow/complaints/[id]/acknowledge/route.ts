import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { complaintAcknowledgeSchema } from "@/lib/validations/workflow-sgq";

// Confirmação de recebimento (ISO 7.9.3.b).
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.complaint.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Reclamação não encontrada.", 404);
    const data = parseBody(complaintAcknowledgeSchema, await request.json());

    const complaint = await prisma.complaint.update({
      where: { id: params.id },
      data: { acknowledgedAt: data.acknowledgedAt, status: "EM_INVESTIGACAO", updatedById: session.user.id },
    });

    await writeAuditLog({ userId: session.user.id, action: "ACKNOWLEDGE", entityType: "Complaint", entityId: complaint.id, description: `Recebimento da Reclamação ${complaint.code} confirmado.` });

    return NextResponse.json({ complaint });
  } catch (error) {
    return handleApiError(error);
  }
}
