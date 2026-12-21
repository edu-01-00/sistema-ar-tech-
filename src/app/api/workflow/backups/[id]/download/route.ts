import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { getStorageDriver } from "@/lib/storage";
import { buildFileDownloadResponse } from "@/lib/download-response";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_sgq.view");
    const log = await prisma.backupLog.findUnique({ where: { id: params.id } });
    if (!log?.storageKey || !log.fileName) throw new ApiError("Arquivo de backup não disponível.", 404);
    const buffer = await getStorageDriver().read(log.storageKey);
    return buildFileDownloadResponse(buffer, log.fileName, "application/json");
  } catch (error) {
    return handleApiError(error);
  }
}
