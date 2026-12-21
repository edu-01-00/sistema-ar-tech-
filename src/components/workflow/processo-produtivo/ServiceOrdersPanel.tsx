"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { SERVICE_ORDER_STATUS_LABELS, SERVICE_ORDER_STATUS_COLORS, CONTRACT_FREQUENCY_LABELS, TEST_MATRIX_LABELS, formatDate } from "@/lib/format";

export interface ServiceOrderRow {
  id: string;
  code: string;
  matrix: string;
  status: string;
  campaignIndex: number;
  totalCampaigns: number;
  scheduledStartDate: string | Date | null;
  proposal: { code: string; client: { corporateName: string; tradeName: string | null } };
  analyzedBy: { name: string } | null;
}

interface ContractedTest {
  id: string;
  name: string;
  code: string;
  isSubcontracted: boolean;
}

const emptyForm = {
  frequency: "PONTUAL",
  totalCampaigns: "1",
  scheduledStartDate: "",
  campaignDurationDays: "1",
  legislationReference: "",
  clientRequirementsOk: false,
  teamAndEquipmentOk: false,
  hasSubcontracting: false,
  subcontractedLabName: "",
};

export function ServiceOrdersPanel({ serviceOrders, canManage }: { serviceOrders: ServiceOrderRow[]; canManage: boolean }) {
  const router = useRouter();
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [contractedTests, setContractedTests] = useState<ContractedTest[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [parameterLocals, setParameterLocals] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function openAnalysis(id: string) {
    setAnalyzingId(id);
    setLoadingDetail(true);
    setForm(emptyForm);
    setError(null);
    const res = await fetch(`/api/workflow/processo-produtivo/service-orders/${id}`);
    const data = await res.json().catch(() => ({}));
    setLoadingDetail(false);
    if (!res.ok) {
      setError(data.error ?? "Não foi possível carregar a Ordem de Serviço.");
      return;
    }
    const tests: ContractedTest[] = data.contractedTests ?? [];
    setContractedTests(tests);
    const initialLocals: Record<string, string> = {};
    tests.forEach((t) => {
      initialLocals[t.id] = "LABORATORIO";
    });
    setParameterLocals(initialLocals);
  }

  async function handleSubmitAnalysis() {
    if (!analyzingId) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/processo-produtivo/service-orders/${analyzingId}/critical-analysis`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        frequency: form.frequency,
        totalCampaigns: Number(form.totalCampaigns),
        scheduledStartDate: form.scheduledStartDate,
        campaignDurationDays: Number(form.campaignDurationDays),
        legislationReference: form.legislationReference || null,
        clientRequirementsOk: form.clientRequirementsOk,
        teamAndEquipmentOk: form.teamAndEquipmentOk,
        hasSubcontracting: form.hasSubcontracting,
        subcontractedLabName: form.subcontractedLabName || null,
        parameterLocals,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Não foi possível aprovar a Análise Crítica.");
      return;
    }
    setAnalyzingId(null);
    router.refresh();
  }

  async function handleRelease(id: string) {
    if (!window.confirm("Liberar esta campanha para Coleta em Campo agora?")) return;
    setReleasingId(id);
    const res = await fetch(`/api/workflow/processo-produtivo/service-orders/${id}/release`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setReleasingId(null);
    if (!res.ok) {
      window.alert(data.error ?? "Não foi possível liberar a campanha.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="card p-5">
      <h2 className="text-sm font-semibold text-gray-800 mb-4">Análise Crítica de Pedidos</h2>
      <div className="mb-3">
        <SearchInput placeholder="Buscar por Nº OS, orçamento ou cliente..." />
      </div>

      {serviceOrders.length === 0 ? (
        <EmptyState title="Nenhuma Ordem de Serviço" description="As OS são geradas automaticamente quando um orçamento é aprovado." />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Nº OS</th>
                <th>Orçamento</th>
                <th>Cliente</th>
                <th>Matriz</th>
                <th>Campanha</th>
                <th>Início Previsto</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {serviceOrders.map((os) => (
                <tr key={os.id}>
                  <td className="font-medium text-gray-800">{os.code}</td>
                  <td>{os.proposal.code}</td>
                  <td>{os.proposal.client.tradeName || os.proposal.client.corporateName}</td>
                  <td>{TEST_MATRIX_LABELS[os.matrix]}</td>
                  <td>
                    {os.campaignIndex}/{os.totalCampaigns}
                  </td>
                  <td>{os.scheduledStartDate ? formatDate(os.scheduledStartDate) : "-"}</td>
                  <td>
                    <Badge className={SERVICE_ORDER_STATUS_COLORS[os.status]}>{SERVICE_ORDER_STATUS_LABELS[os.status]}</Badge>
                  </td>
                  <td className="whitespace-nowrap space-x-2">
                    {canManage && os.status === "AGUARDANDO_ANALISE_CRITICA" && (
                      <button className="text-brand-600 hover:underline text-xs" onClick={() => openAnalysis(os.id)}>
                        Analisar
                      </button>
                    )}
                    {canManage && os.status === "AGENDADA_FUTURA" && (
                      <button className="text-brand-600 hover:underline text-xs" disabled={releasingId === os.id} onClick={() => handleRelease(os.id)}>
                        Liberar Campanha
                      </button>
                    )}
                    {os.status !== "AGUARDANDO_ANALISE_CRITICA" && os.status !== "AGENDADA_FUTURA" && (
                      <a className="text-brand-600 hover:underline text-xs" href={`/api/workflow/processo-produtivo/service-orders/${os.id}/pdf`} target="_blank" rel="noreferrer">
                        Ver PDF
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {analyzingId && (
        <Modal title="Análise Crítica de Pedidos" onClose={() => setAnalyzingId(null)}>
          {loadingDetail ? (
            <p className="text-sm text-gray-500">Carregando...</p>
          ) : (
            <div className="space-y-3">
              {error && <p className="text-xs text-red-600">{error}</p>}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Frequência do Contrato" required>
                  <select className="input" value={form.frequency} onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))}>
                    {Object.entries(CONTRACT_FREQUENCY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Quantidade Total de Campanhas" required>
                  <input type="number" min={1} className="input" value={form.totalCampaigns} onChange={(e) => setForm((f) => ({ ...f, totalCampaigns: e.target.value }))} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Data Prevista de Início (1ª Campanha)" required>
                  <input type="date" className="input" value={form.scheduledStartDate} onChange={(e) => setForm((f) => ({ ...f, scheduledStartDate: e.target.value }))} />
                </Field>
                <Field label="Duração da Campanha (dias)" required>
                  <input type="number" min={1} className="input" value={form.campaignDurationDays} onChange={(e) => setForm((f) => ({ ...f, campaignDurationDays: e.target.value }))} />
                </Field>
              </div>
              <Field label="Legislação / Limite Aplicável">
                <input className="input" value={form.legislationReference} onChange={(e) => setForm((f) => ({ ...f, legislationReference: e.target.value }))} placeholder="Ex: CONAMA 506/2024" />
              </Field>

              <div className="border-t pt-3">
                <p className="text-xs font-medium text-gray-700 mb-2">Local de Realização por Parâmetro</p>
                {contractedTests.length === 0 ? (
                  <p className="text-xs text-gray-500">Nenhum parâmetro contratado para esta matriz.</p>
                ) : (
                  <div className="space-y-2">
                    {contractedTests.map((t) => (
                      <div key={t.id} className="flex items-center justify-between gap-2 text-xs">
                        <span>
                          {t.code} — {t.name} {t.isSubcontracted && <span className="text-amber-600">(subcontratado)</span>}
                        </span>
                        <select
                          className="input !w-40"
                          value={parameterLocals[t.id] ?? "LABORATORIO"}
                          onChange={(e) => setParameterLocals((p) => ({ ...p, [t.id]: e.target.value }))}
                        >
                          <option value="CAMPO">Campo</option>
                          <option value="LABORATORIO">Laboratório</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t pt-3 space-y-2">
                <label className="flex items-center gap-2 text-xs text-gray-700">
                  <input type="checkbox" checked={form.clientRequirementsOk} onChange={(e) => setForm((f) => ({ ...f, clientRequirementsOk: e.target.checked }))} />
                  Requisitos do cliente, pontos de amostragem e métodos definidos e compreendidos
                </label>
                <label className="flex items-center gap-2 text-xs text-gray-700">
                  <input type="checkbox" checked={form.teamAndEquipmentOk} onChange={(e) => setForm((f) => ({ ...f, teamAndEquipmentOk: e.target.checked }))} />
                  Laboratório possui equipe autorizada e equipamentos calibrados para todo o período
                </label>
                <label className="flex items-center gap-2 text-xs text-gray-700">
                  <input type="checkbox" checked={form.hasSubcontracting} onChange={(e) => setForm((f) => ({ ...f, hasSubcontracting: e.target.checked }))} />
                  Haverá subcontratação / provedor externo para algum parâmetro desta OS
                </label>
                {form.hasSubcontracting && (
                  <Field label="Laboratório Subcontratado">
                    <input className="input" value={form.subcontractedLabName} onChange={(e) => setForm((f) => ({ ...f, subcontractedLabName: e.target.value }))} />
                  </Field>
                )}
              </div>

              <button className="btn-primary w-full" disabled={saving} onClick={handleSubmitAnalysis}>
                {saving ? "Salvando..." : "Aprovar Pedido"}
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
