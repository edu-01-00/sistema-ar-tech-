import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { sampleReceptionSchema } from "@/lib/validations/workflow-processo-produtivo";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireAnyPermission(["workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const data = parseBody(sampleReceptionSchema, await request.json());

    const existing = await prisma.sample.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Amostra não encontrada.", 404);

    const sample = await prisma.sample.update({
      where: { id: existing.id },
      data: { receivedAt: data.receivedAt, integrity: data.integrity, integrityNotes: data.integrityNotes || null },
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "Sample",
      entityId: sample.id,
      description: `Amostra ${sample.code} recebida — integridade: ${data.integrity}.`,
    });

    return NextResponse.json({ sample });
  } catch (error) {
    return handleApiError(error);
  }
}
