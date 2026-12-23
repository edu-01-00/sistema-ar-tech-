import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { complaintCloseSchema } from "@/lib/validations/workflow-sgq";
import { getStorageDriver, ALLOWED_DOCUMENT_MIME_TYPES, MAX_DOCUMENT_SIZE_BYTES } from "@/lib/storage";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.complaint.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Reclamação não encontrada.", 404);

    const formData = await request.formData();
    const raw = formData.get("data");
    if (typeof raw !== "string") throw new ApiError("Dados inválidos.", 422);
    const data = parseBody(complaintCloseSchema, JSON.parse(raw));

    const file = formData.get("file");
    let clientResponseKey: string | null = null;
    let clientResponseFile: string | null = null;
    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) throw new ApiError("Apenas arquivos PDF são permitidos.", 422);
      if (file.size > MAX_DOCUMENT_SIZE_BYTES) throw new ApiError("O arquivo excede o tamanho máximo permitido.", 422);
      const buffer = Buffer.from(await file.arrayBuffer());
      clientResponseKey = await getStorageDriver().save({ category: "complaints", fileName: file.name, buffer });
      clientResponseFile = file.name;
    }

    const complaint = await prisma.complaint.update({
      where: { id: params.id },
      data: { finalOpinion: data.finalOpinion, clientResponseKey, clientResponseFile, status: "ENCERRADA", closedAt: new Date(), updatedById: session.user.id },
    });

    await writeAuditLog({ userId: session.user.id, action: "CLOSE", entityType: "Complaint", entityId: complaint.id, description: `Reclamação ${complaint.code} encerrada.` });

    return NextResponse.json({ complaint });
  } catch (error) {
    return handleApiError(error);
  }
}
