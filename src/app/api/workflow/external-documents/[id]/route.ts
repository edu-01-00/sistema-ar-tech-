import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { externalDocumentSchema } from "@/lib/validations/workflow-sgq";
import { getStorageDriver, ALLOWED_DOCUMENT_MIME_TYPES, MAX_DOCUMENT_SIZE_BYTES } from "@/lib/storage";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.externalDocument.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Documento externo não encontrado.", 404);

    const formData = await request.formData();
    const raw = formData.get("data");
    if (typeof raw !== "string") throw new ApiError("Dados inválidos.", 422);
    const data = parseBody(externalDocumentSchema, JSON.parse(raw));

    const file = formData.get("file");
    let storageKey = existing.storageKey;
    let fileName = existing.fileName;
    let mimeType = existing.mimeType;
    let size = existing.size;
    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) throw new ApiError("Apenas arquivos PDF são permitidos.", 422);
      if (file.size > MAX_DOCUMENT_SIZE_BYTES) throw new ApiError("O arquivo excede o tamanho máximo permitido (20MB).", 422);
      const buffer = Buffer.from(await file.arrayBuffer());
      storageKey = await getStorageDriver().save({ category: "external-documents", fileName: file.name, buffer });
      fileName = file.name;
      mimeType = file.type;
      size = file.size;
    }

    const document = await prisma.externalDocument.update({
      where: { id: params.id },
      data: {
        document: data.document,
        controlledBy: data.controlledBy || null,
        registeredAt: data.registeredAt || null,
        updatedAt2: data.updatedAtReference || null,
        returnedAt: data.returnedAt || null,
        placeUsed: data.placeUsed || null,
        externalLink: data.externalLink || null,
        storageKey,
        fileName,
        mimeType,
        size,
        updatedById: session.user.id,
      },
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "ExternalDocument",
      entityId: document.id,
      description: `Documento externo "${document.document}" atualizado.`,
    });

    return NextResponse.json({ document });
  } catch (error) {
    return handleApiError(error);
  }
}
