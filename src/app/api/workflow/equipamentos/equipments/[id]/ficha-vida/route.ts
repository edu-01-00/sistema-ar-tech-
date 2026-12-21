import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import { buildWorkflowDocumentHtml } from "@/lib/pdf/workflow-template";
import { getCompanyLogoDataUri } from "@/lib/pdf/logo";
import { escapeHtml } from "@/lib/pdf/html-utils";
import { buildFileDownloadResponse } from "@/lib/download-response";
import {
  EQUIPMENT_CATEGORY_LABELS,
  EQUIPMENT_LOCATION_LABELS,
  EQUIPMENT_STATUS_LABELS,
  CALIBRATION_OPINION_LABELS,
  VERIFICATION_RESULT_LABELS,
  MAINTENANCE_TYPE_LABELS,
  MAINTENANCE_STATUS_LABELS,
  formatDate,
} from "@/lib/format";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const equipment = await prisma.equipment.findUnique({
      where: { id: params.id },
      include: {
        calibrations: { orderBy: { calibrationDate: "desc" } },
        verifications: { include: { responsible: { select: { name: true } } }, orderBy: { performedAt: "desc" } },
        maintenances: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!equipment) throw new ApiError("Equipamento não encontrado.", 404);

    const company = await prisma.company.findFirst();
    const logoDataUri = await getCompanyLogoDataUri(company);

    const bodyHtml = `
      <table class="data">
        <tr><th>Código</th><td>${escapeHtml(equipment.code)}</td><th>Status</th><td>${EQUIPMENT_STATUS_LABELS[equipment.status]}</td></tr>
        <tr><th>Nome</th><td>${escapeHtml(equipment.name)}</td><th>Categoria</th><td>${EQUIPMENT_CATEGORY_LABELS[equipment.category]}</td></tr>
        <tr><th>Fabricante</th><td>${escapeHtml(equipment.manufacturer)}</td><th>Modelo</th><td>${escapeHtml(equipment.model)}</td></tr>
        <tr><th>Nº de Série</th><td>${escapeHtml(equipment.serialNumber)}</td><th>Local</th><td>${EQUIPMENT_LOCATION_LABELS[equipment.location]}</td></tr>
        <tr><th>Faixa/Capacidade</th><td>${escapeHtml(equipment.measuringRange)}</td><th>Resolução/Exatidão</th><td>${escapeHtml(equipment.resolution)}</td></tr>
        <tr><th>Recebimento</th><td colspan="3">${equipment.receivedAt ? formatDate(equipment.receivedAt) : "-"}</td></tr>
      </table>

      <div class="section-title">Histórico de Calibrações</div>
      <table class="data">
        <thead><tr><th>Nº Certificado</th><th>Laboratório</th><th>Data</th><th>Próx. Calibração</th><th>Parecer</th></tr></thead>
        <tbody>${
          equipment.calibrations
            .map(
              (c) =>
                `<tr><td>${escapeHtml(c.certificateNumber)}</td><td>${escapeHtml(c.calibratingLab)}</td><td>${formatDate(c.calibrationDate)}</td><td>${formatDate(c.nextCalibrationAt)}</td><td>${CALIBRATION_OPINION_LABELS[c.opinion]}</td></tr>`,
            )
            .join("") || `<tr><td colspan="5">Nenhuma calibração registrada.</td></tr>`
        }</tbody>
      </table>

      <div class="section-title">Histórico de Verificações Intermediárias</div>
      <table class="data">
        <thead><tr><th>Código</th><th>Data/Hora</th><th>Valor Nominal</th><th>Valor Lido</th><th>Resultado</th><th>Responsável</th></tr></thead>
        <tbody>${
          equipment.verifications
            .map(
              (v) =>
                `<tr><td>${escapeHtml(v.code)}</td><td>${formatDate(v.performedAt)}</td><td>${v.nominalValue}</td><td>${v.readValue}</td><td>${VERIFICATION_RESULT_LABELS[v.result]}</td><td>${escapeHtml(v.responsible?.name)}</td></tr>`,
            )
            .join("") || `<tr><td colspan="6">Nenhuma verificação registrada.</td></tr>`
        }</tbody>
      </table>

      <div class="section-title">Histórico de Manutenções</div>
      <table class="data">
        <thead><tr><th>Código</th><th>Tipo</th><th>Descrição</th><th>Status</th></tr></thead>
        <tbody>${
          equipment.maintenances
            .map((m) => `<tr><td>${escapeHtml(m.code)}</td><td>${MAINTENANCE_TYPE_LABELS[m.type]}</td><td>${escapeHtml(m.description)}</td><td>${MAINTENANCE_STATUS_LABELS[m.status]}</td></tr>`)
            .join("") || `<tr><td colspan="4">Nenhuma manutenção registrada.</td></tr>`
        }</tbody>
      </table>
    `;

    const html = buildWorkflowDocumentHtml({ title: "Ficha Vida do Equipamento", code: equipment.code, company, logoDataUri, bodyHtml });
    const pdf = await renderHtmlToPdf(html);
    return buildFileDownloadResponse(pdf, `Ficha-Vida-${equipment.code}.pdf`, "application/pdf");
  } catch (error) {
    return handleApiError(error);
  }
}
