import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { getStorageDriver } from "@/lib/storage";
import { buildFileDownloadResponse } from "@/lib/download-response";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_sgq.view");
    const document = await prisma.externalDocument.findUnique({ where: { id: params.id } });
    if (!document?.storageKey || !document.fileName || !document.mimeType) {
      throw new ApiError("Este documento não possui arquivo anexado.", 404);
    }
    const buffer = await getStorageDriver().read(document.storageKey);
    return buildFileDownloadResponse(buffer, document.fileName, document.mimeType);
  } catch (error) {
    return handleApiError(error);
  }
}
