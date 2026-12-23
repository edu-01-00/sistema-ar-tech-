import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { getStorageDriver } from "@/lib/storage";
import { buildFileDownloadResponse } from "@/lib/download-response";

// Visualização do PDF de uma revisão obsoleta (snapshot preservado em QualityDocumentRevision).
export async function GET(_request: Request, { params }: { params: { id: string; revisionId: string } }) {
  try {
    await requirePermission("workflow_sgq.view");
    const revision = await prisma.qualityDocumentRevision.findUnique({ where: { id: params.revisionId } });
    if (!revision || revision.qualityDocumentId !== params.id) throw new ApiError("Revisão não encontrada.", 404);
    if (!revision.storageKey || !revision.fileName || !revision.mimeType) {
      throw new ApiError("Esta revisão não possui arquivo anexado.", 404);
    }
    const buffer = await getStorageDriver().read(revision.storageKey);
    return buildFileDownloadResponse(buffer, revision.fileName, revision.mimeType);
  } catch (error) {
    return handleApiError(error);
  }
}
