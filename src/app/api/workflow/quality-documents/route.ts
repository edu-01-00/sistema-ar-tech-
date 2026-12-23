import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { qualityDocumentSchema } from "@/lib/validations/workflow-sgq";
import { getStorageDriver, ALLOWED_DOCUMENT_MIME_TYPES, MAX_DOCUMENT_SIZE_BYTES } from "@/lib/storage";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const status = request.nextUrl.searchParams.get("status")?.trim();

    const documents = await prisma.qualityDocument.findMany({
      where: {
        ...(status ? { status: status as never } : {}),
        ...(q
          ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { code: { contains: q, mode: "insensitive" as const } }] }
          : {}),
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ documents });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const formData = await request.formData();
    const raw = formData.get("data");
    if (typeof raw !== "string") throw new ApiError("Dados inválidos.", 422);
    const data = parseBody(qualityDocumentSchema, JSON.parse(raw));

    const file = formData.get("file");
    let storageKey: string | null = null;
    let fileName: string | null = null;
    let mimeType: string | null = null;
    let size: number | null = null;
    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) throw new ApiError("Apenas arquivos PDF são permitidos.", 422);
      if (file.size > MAX_DOCUMENT_SIZE_BYTES) throw new ApiError("O arquivo excede o tamanho máximo permitido (20MB).", 422);
      const buffer = Buffer.from(await file.arrayBuffer());
      storageKey = await getStorageDriver().save({ category: "quality-documents", fileName: file.name, buffer });
      fileName = file.name;
      mimeType = file.type;
      size = file.size;
    }

    const existingCode = await prisma.qualityDocument.findUnique({ where: { code: data.code } });
    if (existingCode) throw new ApiError("Já existe um documento com este código.", 422);

    const document = await prisma.$transaction(async (tx) => {
      return tx.qualityDocument.create({
        data: {
          code: data.code,
          name: data.name,
          type: data.type,
          matrix: data.matrix || null,
          content: data.content || null,
          externalLink: data.externalLink || null,
          vigenciaAt: data.vigenciaAt || null,
          nextRevisionAt: data.nextRevisionAt || null,
          controlledCopies: data.controlledCopies ?? [],
          storageKey,
          fileName,
          mimeType,
          size,
          createdById: session.user.id,
          updatedById: session.user.id,
        },
      });
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "CREATE",
      entityType: "QualityDocument",
      entityId: document.id,
      description: `Documento da Lista Mestra "${document.name}" (${document.code}) cadastrado.`,
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
