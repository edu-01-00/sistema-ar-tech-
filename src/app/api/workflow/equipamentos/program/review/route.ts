import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { calibrationProgramReviewSchema } from "@/lib/validations/workflow-equipamentos";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const year = Number(request.nextUrl.searchParams.get("year")) || new Date().getFullYear();
    const review = await prisma.calibrationProgramReview.findUnique({ where: { year }, include: { reviewer: { select: { name: true } } } });
    return NextResponse.json({ review });
  } catch (error) {
    return handleApiError(error);
  }
}

// Análise Crítica do Programa de Calibração — um registro por ano
// (Item 6.4.6), editável a qualquer momento.
export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_equipamentos.manage");
    const data = parseBody(calibrationProgramReviewSchema, await request.json());

    const review = await prisma.calibrationProgramReview.upsert({
      where: { year: data.year },
      create: {
        year: data.year,
        opinion: data.opinion,
        reviewerId: data.reviewerId || null,
        reviewedAt: data.reviewedAt,
        createdById: session.user.id,
      },
      update: {
        opinion: data.opinion,
        reviewerId: data.reviewerId || null,
        reviewedAt: data.reviewedAt,
      },
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "CalibrationProgramReview",
      entityId: review.id,
      description: `Análise Crítica do Programa de Calibração ${data.year} salva.`,
    });

    return NextResponse.json({ review });
  } catch (error) {
    return handleApiError(error);
  }
}
