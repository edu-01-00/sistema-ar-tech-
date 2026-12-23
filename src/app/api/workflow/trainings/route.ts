import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { trainingRecordSchema } from "@/lib/validations/workflow-sgq";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const records = await prisma.trainingRecord.findMany({
      where: q
        ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { employee: { name: { contains: q, mode: "insensitive" as const } } }] }
        : {},
      include: { employee: { select: { name: true, position: true, sector: true } }, signedBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ records });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(trainingRecordSchema, await request.json());
    const year = new Date().getFullYear();

    const record = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "TR", year);
      return tx.trainingRecord.create({
        data: {
          code,
          employeeId: data.employeeId,
          trainings: data.trainings ?? [],
          supervisions: data.supervisions ?? [],
          competencyChecklist: data.competencyChecklist ?? [],
          competencyOpinion: data.competencyOpinion || null,
          conclusion: data.conclusion || null,
          ...(data.conclusion ? { signedById: session.user.id, signedAt: new Date() } : {}),
          createdById: session.user.id,
          updatedById: session.user.id,
        },
        include: { employee: { select: { name: true, position: true, sector: true } } },
      });
    });

    await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "TrainingRecord", entityId: record.id, description: `Registro de Treinamento ${record.code} criado para ${record.employee.name}.` });

    return NextResponse.json({ record }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
