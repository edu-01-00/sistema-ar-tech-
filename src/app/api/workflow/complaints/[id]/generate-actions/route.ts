import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

const bodySchema = z.object({ createTnc: z.boolean().default(false), createAc: z.boolean().default(false) });

// Botão "+Gerar TNC/Ação Corretiva" — só disponível quando a reclamação foi
// avaliada como Procedente (ISO 7.9.6).
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const complaint = await prisma.complaint.findUnique({ where: { id: params.id } });
    if (!complaint) throw new ApiError("Reclamação não encontrada.", 404);
    if (complaint.evaluation !== "PROCEDENTE") throw new ApiError("Só é possível gerar TNC/Ação Corretiva para reclamações procedentes.", 422);
    const data = parseBody(bodySchema, await request.json());
    const year = new Date().getFullYear();

    const result = await prisma.$transaction(async (tx) => {
      let tnc = null;
      let ac = null;
      if (data.createTnc) {
        const tncCode = await nextYearlyWorkflowCode(tx, "TNC", year);
        tnc = await tx.nonConformingWork.create({
          data: {
            code: tncCode,
            year,
            identifiedAt: new Date(),
            origin: "RECLAMACAO",
            description: `Trabalho Não Conforme originado da Reclamação ${complaint.code}.`,
            complaintId: complaint.id,
            createdById: session.user.id,
          },
        });
      }
      if (data.createAc) {
        const acCode = await nextYearlyWorkflowCode(tx, "AC", year);
        ac = await tx.correctiveAction.create({
          data: {
            code: acCode,
            year,
            origin: "RECLAMACAO",
            openedAt: new Date(),
            description: `Ação Corretiva originada da Reclamação ${complaint.code}.`,
            complaintId: complaint.id,
            createdById: session.user.id,
          },
        });
      }
      return { tnc, ac };
    });

    if (result.tnc) {
      await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "NonConformingWork", entityId: result.tnc.id, description: `TNC ${result.tnc.code} gerado a partir da Reclamação ${complaint.code}.` });
    }
    if (result.ac) {
      await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "CorrectiveAction", entityId: result.ac.id, description: `Ação Corretiva ${result.ac.code} gerada a partir da Reclamação ${complaint.code}.` });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
