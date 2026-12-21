import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { nonConformingWorkNotificationSchema } from "@/lib/validations/workflow-sgq";
import { getStorageDriver, ALLOWED_DOCUMENT_MIME_TYPES, MAX_DOCUMENT_SIZE_BYTES } from "@/lib/storage";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.nonConformingWork.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Trabalho Não Conforme não encontrado.", 404);

    const formData = await request.formData();
    const raw = formData.get("data");
    if (typeof raw !== "string") throw new ApiError("Dados inválidos.", 422);
    const data = parseBody(nonConformingWorkNotificationSchema, JSON.parse(raw));

    const file = formData.get("file");
    let proofStorageKey: string | null = null;
    let proofFileName: string | null = null;
    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) throw new ApiError("Apenas arquivos PDF são permitidos.", 422);
      if (file.size > MAX_DOCUMENT_SIZE_BYTES) throw new ApiError("O arquivo excede o tamanho máximo permitido.", 422);
      const buffer = Buffer.from(await file.arrayBuffer());
      proofStorageKey = await getStorageDriver().save({ category: "non-conforming-works", fileName: file.name, buffer });
      proofFileName = file.name;
    }

    const work = await prisma.nonConformingWork.update({
      where: { id: params.id },
      data: { clientNotifiedAt: data.clientNotifiedAt, revisedReport: data.revisedReport || null, proofStorageKey, proofFileName },
    });

    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "NonConformingWork", entityId: work.id, description: `Notificação ao cliente registrada para o TNC ${work.code}.` });

    return NextResponse.json({ work });
  } catch (error) {
    return handleApiError(error);
  }
}
