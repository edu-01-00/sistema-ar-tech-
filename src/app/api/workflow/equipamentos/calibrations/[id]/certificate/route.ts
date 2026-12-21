import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { getStorageDriver } from "@/lib/storage";
import { buildFileDownloadResponse } from "@/lib/download-response";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const calibration = await prisma.equipmentCalibration.findUnique({ where: { id: params.id } });
    if (!calibration?.certificateStorageKey || !calibration.certificateFileName || !calibration.certificateMimeType) {
      throw new ApiError("Esta calibração não possui certificado anexado.", 404);
    }
    const buffer = await getStorageDriver().read(calibration.certificateStorageKey);
    return buildFileDownloadResponse(buffer, calibration.certificateFileName, calibration.certificateMimeType);
  } catch (error) {
    return handleApiError(error);
  }
}
