import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { trainingRecordSchema } from "@/lib/validations/workflow-sgq";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.trainingRecord.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Registro não encontrado.", 404);
    const data = parseBody(trainingRecordSchema, await request.json());

    const wasSigned = Boolean(existing.signedAt);
    const record = await prisma.trainingRecord.update({
      where: { id: params.id },
      data: {
        employeeId: data.employeeId,
        trainings: data.trainings ?? [],
        supervisions: data.supervisions ?? [],
        competencyChecklist: data.competencyChecklist ?? [],
        competencyOpinion: data.competencyOpinion || null,
        conclusion: data.conclusion || null,
        ...(data.conclusion && !wasSigned ? { signedById: session.user.id, signedAt: new Date() } : {}),
        updatedById: session.user.id,
      },
      include: { employee: { select: { name: true, position: true, sector: true } } },
    });

    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "TrainingRecord", entityId: record.id, description: `Registro de Treinamento ${record.code} atualizado.` });

    return NextResponse.json({ record });
  } catch (error) {
    return handleApiError(error);
  }
}
