import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import { buildWorkflowDocumentHtml } from "@/lib/pdf/workflow-template";
import { getCompanyLogoDataUri } from "@/lib/pdf/logo";
import { escapeHtml } from "@/lib/pdf/html-utils";
import { buildFileDownloadResponse } from "@/lib/download-response";
import { CALIBRATION_OPINION_LABELS, formatDate } from "@/lib/format";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const calibration = await prisma.equipmentCalibration.findUnique({ where: { id: params.id }, include: { equipment: true } });
    if (!calibration) throw new ApiError("Calibração não encontrada.", 404);

    const company = await prisma.company.findFirst();
    const logoDataUri = await getCompanyLogoDataUri(company);

    const bodyHtml = `
      <table class="data">
        <tr><th>Equipamento</th><td>${escapeHtml(calibration.equipment.name)} (${escapeHtml(calibration.equipment.code)})</td></tr>
        <tr><th>Nº do Certificado</th><td>${escapeHtml(calibration.certificateNumber)}</td></tr>
        <tr><th>Laboratório Calibrador</th><td>${escapeHtml(calibration.calibratingLab)}</td></tr>
        <tr><th>Acreditado RBC/ISO 17025</th><td>${calibration.accreditedRbc ? "Sim" : "Não"}</td></tr>
        <tr><th>Data da Calibração</th><td>${formatDate(calibration.calibrationDate)}</td></tr>
        <tr><th>Próxima Calibração</th><td>${formatDate(calibration.nextCalibrationAt)}</td></tr>
        <tr><th>Erro Máximo Admissível (EMA)</th><td>${escapeHtml(calibration.ema)}</td></tr>
        <tr><th>Maior Erro + Incerteza</th><td>${escapeHtml(calibration.maxErrorFound)}</td></tr>
        <tr><th>Fator de Correção Aplicável</th><td>${calibration.correctionFactorApplicable ? `Sim — ${escapeHtml(calibration.correctionFactorValue)}` : "Não"}</td></tr>
      </table>
      <div class="section-title">Parecer da Análise Crítica</div>
      <p><strong>${CALIBRATION_OPINION_LABELS[calibration.opinion]}</strong></p>
    `;

    const html = buildWorkflowDocumentHtml({
      title: "Ficha de Análise Crítica de Certificado de Calibração",
      code: calibration.certificateNumber,
      company,
      logoDataUri,
      bodyHtml,
    });
    const pdf = await renderHtmlToPdf(html);
    return buildFileDownloadResponse(pdf, `Analise-Critica-${calibration.equipment.code}-${calibration.certificateNumber}.pdf`, "application/pdf");
  } catch (error) {
    return handleApiError(error);
  }
}
