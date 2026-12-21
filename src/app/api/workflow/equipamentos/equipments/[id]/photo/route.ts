import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { getStorageDriver } from "@/lib/storage";
import { buildFileDownloadResponse } from "@/lib/download-response";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const equipment = await prisma.equipment.findUnique({ where: { id: params.id } });
    if (!equipment?.photoStorageKey || !equipment.photoFileName || !equipment.photoMimeType) {
      throw new ApiError("Este equipamento não possui foto anexada.", 404);
    }
    const buffer = await getStorageDriver().read(equipment.photoStorageKey);
    return buildFileDownloadResponse(buffer, equipment.photoFileName, equipment.photoMimeType);
  } catch (error) {
    return handleApiError(error);
  }
}
