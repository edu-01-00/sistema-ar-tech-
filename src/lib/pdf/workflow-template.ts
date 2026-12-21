import type { Company } from "@prisma/client";
import { formatDateTime } from "@/lib/format";
import { escapeHtml } from "@/lib/pdf/html-utils";

// Layout compartilhado (cabeçalho com logo/empresa + rodapé com data de
// emissão) usado por todos os documentos exportáveis do WorkFlow/SGQ
// (auditorias, ações corretivas, riscos, etc.), para manter identidade
// visual única em todo o módulo.
export function buildWorkflowDocumentHtml(params: {
  title: string;
  code: string;
  company: Company | null;
  logoDataUri?: string | null;
  bodyHtml: string;
}): string {
  const { title, code, company, logoDataUri, bodyHtml } = params;
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #1f2937; font-size: 12px; margin: 0; }
  .header { display:flex; align-items:center; justify-content:space-between; border-bottom: 2px solid #1d4ed8; padding-bottom: 10px; margin-bottom: 16px; }
  .header .brand { display:flex; align-items:center; gap: 10px; }
  .header img { height: 46px; }
  .header .company-name { font-size: 13px; font-weight: 700; color: #1d4ed8; }
  .header .doc-meta { text-align: right; font-size: 11px; color: #4b5563; }
  h1 { font-size: 15px; margin: 0 0 14px; color: #111827; }
  table.data { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
  table.data th, table.data td { border: 1px solid #d1d5db; padding: 5px 8px; font-size: 11px; text-align: left; vertical-align: top; }
  table.data th { background: #f3f4f6; }
  .section-title { font-size: 12px; font-weight: 700; margin: 16px 0 6px; color: #1d4ed8; }
  .footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid #e5e7eb; font-size: 10px; color: #9ca3af; }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">
      ${logoDataUri ? `<img src="${logoDataUri}" alt="logo"/>` : ""}
      <span class="company-name">${escapeHtml(company?.name ?? "")}</span>
    </div>
    <div class="doc-meta">
      <div><strong>${escapeHtml(code)}</strong></div>
      <div>Emitido em ${formatDateTime(new Date())}</div>
    </div>
  </div>
  <h1>${escapeHtml(title)}</h1>
  ${bodyHtml}
  <div class="footer">Documento gerado pelo sistema WorkFlow — Gestão da Qualidade (ISO/IEC 17025).</div>
</body>
</html>`;
}
