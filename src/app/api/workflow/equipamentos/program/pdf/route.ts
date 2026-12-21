import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError } from "@/lib/api-helpers";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import { buildWorkflowDocumentHtml } from "@/lib/pdf/workflow-template";
import { getCompanyLogoDataUri } from "@/lib/pdf/logo";
import { escapeHtml, nl2br } from "@/lib/pdf/html-utils";
import { buildFileDownloadResponse } from "@/lib/download-response";
import { EQUIPMENT_LOCATION_LABELS, calibrationDeadlineStatus, formatDate } from "@/lib/format";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const year = Number(request.nextUrl.searchParams.get("year")) || new Date().getFullYear();

    const equipments = await prisma.equipment.findMany({ orderBy: { code: "asc" } });
    const review = await prisma.calibrationProgramReview.findUnique({ where: { year }, include: { reviewer: { select: { name: true } } } });
    const company = await prisma.company.findFirst();
    const logoDataUri = await getCompanyLogoDataUri(company);

    const bodyHtml = `
      <table class="data">
        <thead><tr><th>Código</th><th>Equipamento</th><th>Local</th><th>Próx. Calibração</th><th>Situação</th></tr></thead>
        <tbody>${equipments
          .map((e) => {
            const deadline = calibrationDeadlineStatus(e.nextCalibrationAt);
            return `<tr><td>${escapeHtml(e.code)}</td><td>${escapeHtml(e.name)}</td><td>${EQUIPMENT_LOCATION_LABELS[e.location]}</td><td>${e.nextCalibrationAt ? formatDate(e.nextCalibrationAt) : "-"}</td><td>${deadline.label}</td></tr>`;
          })
          .join("")}</tbody>
      </table>
      <div class="section-title">Análise Crítica do Programa (${year})</div>
      <p>${review ? nl2br(review.opinion) : "Nenhuma análise crítica registrada para este ano."}</p>
      ${review ? `<p>Responsável: ${escapeHtml(review.reviewer?.name)} — Data: ${formatDate(review.reviewedAt)}</p>` : ""}
    `;

    const html = buildWorkflowDocumentHtml({ title: `Programa de Calibração ${year}`, code: `PCAL-${year}`, company, logoDataUri, bodyHtml });
    const pdf = await renderHtmlToPdf(html);
    return buildFileDownloadResponse(pdf, `Programa-de-Calibracao-${year}.pdf`, "application/pdf");
  } catch (error) {
    return handleApiError(error);
  }
}
