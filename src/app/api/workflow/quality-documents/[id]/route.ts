import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { qualityDocumentSchema } from "@/lib/validations/workflow-sgq";
import { getStorageDriver, ALLOWED_DOCUMENT_MIME_TYPES, MAX_DOCUMENT_SIZE_BYTES } from "@/lib/storage";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_sgq.view");
    const document = await prisma.qualityDocument.findUnique({
      where: { id: params.id },
      include: { revisions: { orderBy: { revision: "desc" } } },
    });
    if (!document) throw new ApiError("Documento não encontrado.", 404);
    return NextResponse.json({ document });
  } catch (error) {
    return handleApiError(error);
  }
}

// Atualizar grava uma nova revisão: o conteúdo anterior é preservado em
// QualityDocumentRevision (cópia obsoleta), o documento vigente avança o
// número de revisão e recebe os novos dados.
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.qualityDocument.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Documento não encontrado.", 404);

    const formData = await request.formData();
    const raw = formData.get("data");
    if (typeof raw !== "string") throw new ApiError("Dados inválidos.", 422);
    const data = parseBody(qualityDocumentSchema, JSON.parse(raw));

    if (data.code !== existing.code) {
      const codeTaken = await prisma.qualityDocument.findUnique({ where: { code: data.code } });
      if (codeTaken) throw new ApiError("Já existe um documento com este código.", 422);
    }

    const file = formData.get("file");
    let storageKey = existing.storageKey;
    let fileName = existing.fileName;
    let mimeType = existing.mimeType;
    let size = existing.size;
    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) throw new ApiError("Apenas arquivos PDF são permitidos.", 422);
      if (file.size > MAX_DOCUMENT_SIZE_BYTES) throw new ApiError("O arquivo excede o tamanho máximo permitido (20MB).", 422);
      const buffer = Buffer.from(await file.arrayBuffer());
      storageKey = await getStorageDriver().save({ category: "quality-documents", fileName: file.name, buffer });
      fileName = file.name;
      mimeType = file.type;
      size = file.size;
    }

    const generateRevision = data.generateRevision !== false;

    const document = await prisma.$transaction(async (tx) => {
      if (generateRevision) {
        await tx.qualityDocumentRevision.create({
          data: {
            qualityDocumentId: existing.id,
            revision: existing.revision,
            name: existing.name,
            content: existing.content,
            externalLink: existing.externalLink,
            storageKey: existing.storageKey,
            fileName: existing.fileName,
            mimeType: existing.mimeType,
            size: existing.size,
            createdById: session.user.id,
          },
        });
      }
      return tx.qualityDocument.update({
        where: { id: existing.id },
        data: {
          code: data.code,
          name: data.name,
          type: data.type,
          matrix: data.matrix || null,
          content: data.content || null,
          externalLink: data.externalLink || null,
          vigenciaAt: data.vigenciaAt || null,
          nextRevisionAt: data.nextRevisionAt || null,
          controlledCopies: data.controlledCopies ?? existing.controlledCopies ?? [],
          storageKey,
          fileName,
          mimeType,
          size,
          ...(generateRevision ? { revision: { increment: 1 } } : {}),
          updatedById: session.user.id,
        },
      });
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "QualityDocument",
      entityId: document.id,
      description: generateRevision
        ? `Documento "${document.name}" (${document.code}) revisado — revisão ${document.revision}.`
        : `Documento "${document.name}" (${document.code}) atualizado (sem gerar nova revisão).`,
    });

    return NextResponse.json({ document });
  } catch (error) {
    return handleApiError(error);
  }
}
