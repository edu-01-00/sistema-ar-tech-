"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { PRODUCTION_PROCESS_STATUS_LABELS, PRODUCTION_PROCESS_STATUS_COLORS, TEST_MATRIX_LABELS } from "@/lib/format";

export interface ProductionProcessRow {
  id: string;
  code: string;
  status: string;
  serviceOrder: { code: string; matrix: string; proposal: { code: string; client: { corporateName: string } } };
}

export function ProductionProcessesPanel({ productionProcesses, canManage, canEdit }: { productionProcesses: ProductionProcessRow[]; canManage: boolean; canEdit: boolean }) {
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detail, setDetail] = useState<{ status: string; code: string; resultsData: unknown; calculationsNotes: string | null; subcontractedResultsNotes: string | null; subcontractedReportFileName: string | null } | null>(null);
  const [resultsData, setResultsData] = useState("");
  const [calculationsNotes, setCalculationsNotes] = useState("");
  const [subcontractedResultsNotes, setSubcontractedResultsNotes] = useState("");
  const [cq, setCq] = useState({ cqBlankOk: false, cqLeakTestOk: false, cqSpanOk: false, cqAcousticVerificationOk: false, cqDuplicateOk: false });
  const [cqNotes, setCqNotes] = useState("");
  const [conformityDeclaration, setConformityDeclaration] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openDetail(id: string) {
    setOpenId(id);
    setLoadingDetail(true);
    setError(null);
    const res = await fetch(`/api/workflow/processo-produtivo/production-processes/${id}`);
    const data = await res.json().catch(() => ({}));
    setLoadingDetail(false);
    if (!res.ok) {
      setError(data.error ?? "Não foi possível carregar o Processo Produtivo.");
      return;
    }
    const pp = data.productionProcess;
    setDetail(pp);
    setResultsData(pp.resultsData ? JSON.stringify(pp.resultsData, null, 2) : "");
    setCalculationsNotes(pp.calculationsNotes ?? "");
    setSubcontractedResultsNotes(pp.subcontractedResultsNotes ?? "");
    setCq({
      cqBlankOk: pp.cqBlankOk ?? false,
      cqLeakTestOk: pp.cqLeakTestOk ?? false,
      cqSpanOk: pp.cqSpanOk ?? false,
      cqAcousticVerificationOk: pp.cqAcousticVerificationOk ?? false,
      cqDuplicateOk: pp.cqDuplicateOk ?? false,
    });
    setCqNotes(pp.cqNotes ?? "");
    setConformityDeclaration(pp.conformityDeclaration ?? "");
  }

  async function handleSaveCalculations() {
    if (!openId) return;
    setSaving(true);
    setError(null);
    const fd = new FormData();
    let parsed: unknown = null;
    try {
      parsed = resultsData.trim() ? JSON.parse(resultsData) : null;
    } catch {
      setSaving(false);
      setError("Os dados/resultados devem estar em formato JSON válido.");
      return;
    }
    fd.append("data", JSON.stringify({ resultsData: parsed, calculationsNotes: calculationsNotes || null, subcontractedResultsNotes: subcontractedResultsNotes || null }));
    const fileInput = document.getElementById("subcontracted-report-file") as HTMLInputElement | null;
    if (fileInput?.files?.[0]) fd.append("subcontractedReport", fileInput.files[0]);

    const res = await fetch(`/api/workflow/processo-produtivo/production-processes/${openId}`, { method: "PATCH", body: fd });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Não foi possível salvar os cálculos.");
      return;
    }
    setOpenId(null);
    router.refresh();
  }

  async function handleIssue() {
    if (!openId) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/processo-produtivo/production-processes/${openId}/issue`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...cq, cqNotes: cqNotes || null, conformityDeclaration: conformityDeclaration || null }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Não foi possível emitir o Relatório Final.");
      return;
    }
    setOpenId(null);
    router.refresh();
  }

  async function handleConfirmEnvio(id: string) {
    if (!window.confirm("Confirmar envio do Relatório Final ao cliente? Isso disparará a Pesquisa de Satisfação.")) return;
    const res = await fetch(`/api/workflow/processo-produtivo/production-processes/${id}/confirm-envio`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      window.alert(data.error ?? "Não foi possível confirmar o envio.");
      return;
    }
    window.alert(`Relatório entregue. Pesquisa de Satisfação ${data.survey?.code ?? ""} criada.`);
    router.refresh();
  }

  return (
    <div className="card p-5">
      <h2 className="text-sm font-semibold text-gray-800 mb-4">Ensaios, Cálculos e Relatório Final</h2>
      <div className="mb-3">
        <SearchInput placeholder="Buscar por código, OS ou cliente..." />
      </div>

      {productionProcesses.length === 0 ? (
        <EmptyState title="Nenhum Processo Produtivo" description="Gerado automaticamente ao liberar uma campanha na Análise Crítica de Pedidos." />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nº OS</th>
                <th>Cliente</th>
                <th>Matriz</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {productionProcesses.map((pp) => (
                <tr key={pp.id}>
                  <td className="font-medium text-gray-800">{pp.code}</td>
                  <td>{pp.serviceOrder.code}</td>
                  <td>{pp.serviceOrder.proposal.client.corporateName}</td>
                  <td>{TEST_MATRIX_LABELS[pp.serviceOrder.matrix]}</td>
                  <td>
                    <Badge className={PRODUCTION_PROCESS_STATUS_COLORS[pp.status]}>{PRODUCTION_PROCESS_STATUS_LABELS[pp.status]}</Badge>
                  </td>
                  <td className="whitespace-nowrap space-x-2">
                    {canEdit && <button className="text-brand-600 hover:underline text-xs" onClick={() => openDetail(pp.id)}>Abrir/Lançar</button>}
                    <a className="text-brand-600 hover:underline text-xs" href={`/api/workflow/processo-produtivo/production-processes/${pp.id}/pdf`} target="_blank" rel="noreferrer">
                      Ver PDF
                    </a>
                    {canManage && pp.status === "EMITIDO" && (
                      <button className="text-brand-600 hover:underline text-xs" onClick={() => handleConfirmEnvio(pp.id)}>
                        Confirmar Envio
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {openId && (
        <Modal title="Ensaios, Cálculos e Relatório Final" onClose={() => setOpenId(null)}>
          {loadingDetail || !detail ? (
            <p className="text-sm text-gray-500">Carregando...</p>
          ) : (
            <div className="space-y-3">
              {error && <p className="text-xs text-red-600">{error}</p>}
              <p className="text-xs text-gray-500">Status atual: {PRODUCTION_PROCESS_STATUS_LABELS[detail.status]}</p>

              <Field label="Dados Brutos / Resultados (JSON)">
                <textarea className="input font-mono text-xs" rows={6} value={resultsData} onChange={(e) => setResultsData(e.target.value)} placeholder='{"PTS": {"resultado": 12.5, "incerteza": 1.1}}' />
              </Field>
              <Field label="Observações de Cálculo">
                <textarea className="input" rows={2} value={calculationsNotes} onChange={(e) => setCalculationsNotes(e.target.value)} />
              </Field>
              <Field label="Resultados / Observações de Itens Subcontratados">
                <textarea className="input" rows={2} value={subcontractedResultsNotes} onChange={(e) => setSubcontractedResultsNotes(e.target.value)} />
              </Field>
              <Field label="Anexar Laudo do Subcontratado (PDF)">
                <input id="subcontracted-report-file" type="file" accept="application/pdf" className="input" />
                {detail.subcontractedReportFileName && <p className="text-xs text-gray-500 mt-1">Atual: {detail.subcontractedReportFileName}</p>}
              </Field>
              <button className="btn-secondary w-full" disabled={saving} onClick={handleSaveCalculations}>
                {saving ? "Salvando..." : "Salvar Dados/Cálculos"}
              </button>

              {canManage && detail.status !== "EMITIDO" && detail.status !== "ENTREGUE" && (
                <div className="border-t pt-3 space-y-2">
                  <p className="text-xs font-medium text-gray-700">Controle de Qualidade Interno (obrigatório para emissão)</p>
                  {([
                    ["cqBlankOk", "Branco"],
                    ["cqLeakTestOk", "Teste de Estanqueidade"],
                    ["cqSpanOk", "Span do Analisador"],
                    ["cqAcousticVerificationOk", "Verificação Acústica"],
                    ["cqDuplicateOk", "Duplicata"],
                  ] as const).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-xs text-gray-700">
                      <input type="checkbox" checked={cq[key]} onChange={(e) => setCq((c) => ({ ...c, [key]: e.target.checked }))} />
                      {label} — CQ Aprovado
                    </label>
                  ))}
                  <Field label="Notas do CQ">
                    <textarea className="input" rows={2} value={cqNotes} onChange={(e) => setCqNotes(e.target.value)} />
                  </Field>
                  <Field label="Declaração de Conformidade">
                    <textarea className="input" rows={2} value={conformityDeclaration} onChange={(e) => setConformityDeclaration(e.target.value)} />
                  </Field>
                  <button className="btn-primary w-full" disabled={saving} onClick={handleIssue}>
                    {saving ? "Emitindo..." : "Emitir Relatório Final"}
                  </button>
                </div>
              )}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
