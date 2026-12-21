import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { getStorageDriver } from "@/lib/storage";
import { buildFileDownloadResponse } from "@/lib/download-response";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const equipment = await prisma.equipment.findUnique({ where: { id: params.id } });
    if (!equipment?.manualStorageKey || !equipment.manualFileName || !equipment.manualMimeType) {
      throw new ApiError("Este equipamento não possui manual anexado.", 404);
    }
    const buffer = await getStorageDriver().read(equipment.manualStorageKey);
    return buildFileDownloadResponse(buffer, equipment.manualFileName, equipment.manualMimeType);
  } catch (error) {
    return handleApiError(error);
  }
}
