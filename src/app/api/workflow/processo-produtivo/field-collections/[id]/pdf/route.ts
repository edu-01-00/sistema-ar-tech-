import { prisma } from "@/lib/prisma";
import { requireAnyPermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import { buildWorkflowDocumentHtml } from "@/lib/pdf/workflow-template";
import { getCompanyLogoDataUri } from "@/lib/pdf/logo";
import { escapeHtml } from "@/lib/pdf/html-utils";
import { buildFileDownloadResponse } from "@/lib/download-response";
import { RINGELMANN_GRADE_LABELS, formatDateTime } from "@/lib/format";

type RingelmannObservation = { time: string; grade: string; notes?: string | null };

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const fieldCollection = await prisma.fieldCollection.findUnique({
      where: { id: params.id },
      include: {
        serviceOrder: { include: { proposal: { include: { client: true } } } },
        technician: { select: { name: true } },
        samples: true,
      },
    });
    if (!fieldCollection) throw new ApiError("Ficha de Campo não encontrada.", 404);

    const company = await prisma.company.findFirst();
    const logoDataUri = await getCompanyLogoDataUri(company);
    const observations = (fieldCollection.ringelmannObservations as RingelmannObservation[] | null) || [];

    const bodyHtml = `
      <table class="data">
        <tr><th>Código</th><td>${escapeHtml(fieldCollection.code)}</td><th>Nº OS</th><td>${escapeHtml(fieldCollection.serviceOrder.code)}</td></tr>
        <tr><th>Cliente</th><td>${escapeHtml(fieldCollection.serviceOrder.proposal.client.corporateName)}</td><th>Ponto</th><td>${escapeHtml(fieldCollection.pointLabel)}</td></tr>
        <tr><th>Dia da Campanha</th><td>${fieldCollection.dayIndex}/${fieldCollection.totalDays}</td><th>Data/Hora Agendada</th><td>${formatDateTime(fieldCollection.scheduledAt)}</td></tr>
        <tr><th>Técnico Coletor</th><td>${escapeHtml(fieldCollection.technician?.name)}</td><th>Realizado em</th><td>${fieldCollection.performedAt ? formatDateTime(fieldCollection.performedAt) : "-"}</td></tr>
        <tr><th>GPS</th><td colspan="3">${escapeHtml(fieldCollection.gpsLatitude)}, ${escapeHtml(fieldCollection.gpsLongitude)}</td></tr>
      </table>

      <div class="section-title">Escala de Ringelmann</div>
      <table class="data">
        <thead><tr><th>Horário</th><th>Grau / Densidade</th><th>Observações</th></tr></thead>
        <tbody>${
          observations
            .map((o) => `<tr><td>${escapeHtml(o.time)}</td><td>${RINGELMANN_GRADE_LABELS[o.grade] || escapeHtml(o.grade)}</td><td>${escapeHtml(o.notes)}</td></tr>`)
            .join("") || `<tr><td colspan="3">Nenhuma observação registrada.</td></tr>`
        }</tbody>
      </table>

      <div class="section-title">Desvios de Campo</div>
      <p>${escapeHtml(fieldCollection.deviations) || "Nenhum desvio registrado."}</p>

      <div class="section-title">Declaração de Consumo de Combustível e Regime Operacional</div>
      <table class="data">
        <tr><th>Combustível</th><td>${escapeHtml(fieldCollection.fuelType)}</td><th>Taxa de Consumo</th><td>${escapeHtml(fieldCollection.fuelConsumptionRate)}</td></tr>
        <tr><th>Carga Operacional</th><td>${escapeHtml(fieldCollection.operationalLoadPercent)}%</td><th>Responsável</th><td>${escapeHtml(fieldCollection.declarantName)} (${escapeHtml(fieldCollection.declarantRole)})</td></tr>
      </table>
      ${fieldCollection.signatureDataUrl ? `<p>Assinatura:</p><img src="${fieldCollection.signatureDataUrl}" style="max-width:260px;border:1px solid #ccc;" />` : "<p>Declaração não assinada.</p>"}

      <div class="section-title">Amostras Geradas (Cadeia de Custódia)</div>
      <table class="data">
        <thead><tr><th>Código</th><th>Parâmetro</th><th>Réplica</th><th>Destino</th></tr></thead>
        <tbody>${
          fieldCollection.samples
            .map((s) => `<tr><td>${escapeHtml(s.code)}</td><td>${escapeHtml(s.parameterLabel)}</td><td>${escapeHtml(s.replicateLabel)}</td><td>${s.destination}</td></tr>`)
            .join("") || `<tr><td colspan="4">Nenhum parâmetro de laboratório (todos os parâmetros desta OS são de Campo).</td></tr>`
        }</tbody>
      </table>
    `;

    const html = buildWorkflowDocumentHtml({ title: "Ficha de Campo e Cadeia de Custódia", code: fieldCollection.code, company, logoDataUri, bodyHtml });
    const pdf = await renderHtmlToPdf(html);
    return buildFileDownloadResponse(pdf, `Ficha-Campo-${fieldCollection.code}.pdf`, "application/pdf");
  } catch (error) {
    return handleApiError(error);
  }
}
