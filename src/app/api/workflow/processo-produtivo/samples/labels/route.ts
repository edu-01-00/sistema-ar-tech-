import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import { getCompanyLogoDataUri } from "@/lib/pdf/logo";
import { escapeHtml } from "@/lib/pdf/html-utils";
import { buildFileDownloadResponse } from "@/lib/download-response";
import { formatDate } from "@/lib/format";

// Impressão de Etiquetas em Lote (Item 7.4.2): gera 1 etiqueta por amostra
// (porta-filtros, envelopes, béqueres e frascos), com Logo, Código Único,
// Nº OS, Ponto/Estação, Sigla do Parâmetro, Dia/Réplica e Data.
export async function GET(request: NextRequest) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const fieldCollectionId = request.nextUrl.searchParams.get("fieldCollectionId")?.trim();
    if (!fieldCollectionId) throw new ApiError("Informe a ficha de coleta.", 422);

    const fieldCollection = await prisma.fieldCollection.findUnique({
      where: { id: fieldCollectionId },
      include: { serviceOrder: { select: { code: true } }, samples: true },
    });
    if (!fieldCollection) throw new ApiError("Ficha de Campo não encontrada.", 404);

    const company = await prisma.company.findFirst();
    const logoDataUri = await getCompanyLogoDataUri(company);

    const labelsHtml = fieldCollection.samples
      .map(
        (s) => `
        <div class="label">
          ${logoDataUri ? `<img src="${logoDataUri}" />` : ""}
          <div class="label-code">${escapeHtml(s.code)}</div>
          <div>OS: ${escapeHtml(fieldCollection.serviceOrder.code)} — ${escapeHtml(fieldCollection.pointLabel)}</div>
          <div>Parâmetro: ${escapeHtml(s.parameterLabel)} ${s.mediaLabel ? `(${escapeHtml(s.mediaLabel)})` : ""}</div>
          <div>Réplica: ${escapeHtml(s.replicateLabel)} — ${formatDate(s.createdAt)}</div>
        </div>`,
      )
      .join("");

    const html = `<!doctype html><html><head><meta charset="utf-8" /><style>
      body { font-family: Arial, sans-serif; margin: 0; padding: 12px; }
      .label-grid { display: flex; flex-wrap: wrap; gap: 8px; }
      .label { width: 240px; border: 1px solid #333; border-radius: 4px; padding: 8px; font-size: 10px; }
      .label img { max-height: 24px; margin-bottom: 4px; }
      .label-code { font-weight: bold; font-size: 12px; }
    </style></head><body><div class="label-grid">${labelsHtml || "<p>Nenhuma amostra gerada para esta ficha (todos os parâmetros são de Campo).</p>"}</div></body></html>`;

    const pdf = await renderHtmlToPdf(html);
    return buildFileDownloadResponse(pdf, `Etiquetas-${fieldCollection.code}.pdf`, "application/pdf");
  } catch (error) {
    return handleApiError(error);
  }
}
