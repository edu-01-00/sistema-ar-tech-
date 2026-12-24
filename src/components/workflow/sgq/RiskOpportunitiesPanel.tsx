"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { SectionUpdatedBadge } from "@/components/workflow/SectionUpdatedBadge";
import { formatDate } from "@/lib/format";
import {
  RISK_ACTION_STATUS_LABELS,
  RISK_LEVEL_LABELS,
  RISK_LEVEL_COLORS,
  RISK_EFFECTIVENESS_RESULT_LABELS,
  OPPORTUNITY_STATUS_LABELS,
  OPPORTUNITY_PRIORITY_LABELS,
  OPPORTUNITY_PRIORITY_COLORS,
} from "@/lib/format";

export interface RiskRecordRow {
  id: string;
  code: string;
  event: string;
  cause: string | null;
  gravity: number;
  urgency: number;
  tendency: number;
  gutTotal: number;
  riskLevel: string;
  mitigationAction: string | null;
  responsibleId: string | null;
  responsible?: { name: string } | null;
  deadline: string | Date | null;
  status: string;
  effectivenessMethod: string | null;
  effectivenessResult: string | null;
  updatedAt: Date;
  updatedBy?: { name: string } | null;
}

export interface OpportunityRecordRow {
  id: string;
  code: string;
  title: string;
  expectedGain: string | null;
  implementationPlan: string | null;
  actionPlanDetail: string | null;
  technicalViability: number;
  financialViability: number;
  sgImpact: number;
  score: number;
  priority: string;
  responsibleId: string | null;
  responsible?: { name: string } | null;
  status: string;
  updatedAt: Date;
  updatedBy?: { name: string } | null;
}

const emptyRiskForm = {
  event: "",
  cause: "",
  gravity: "3",
  urgency: "3",
  tendency: "3",
  mitigationAction: "",
  responsibleId: "",
  deadline: "",
  status: "NAO_INICIADO",
  effectivenessMethod: "",
  effectivenessResult: "",
};

const emptyOpportunityForm = {
  title: "",
  expectedGain: "",
  implementationPlan: "",
  actionPlanDetail: "",
  technicalViability: "3",
  financialViability: "3",
  sgImpact: "3",
  responsibleId: "",
  status: "NAO_INICIADO",
};

function ScaleSelect({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <Field label={label} required>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </Field>
  );
}

function StatTable({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  return (
    <div className="border border-gray-200 rounded-md p-3">
      <p className="text-xs font-medium text-gray-600 mb-2">{title}</p>
      <div className="space-y-1">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between text-xs">
            <span className="text-gray-600">{r.label}</span>
            <span className="font-semibold text-gray-800">{r.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RiskOpportunitiesPanel({
  risks,
  opportunities,
  employees,
  canManage,
  lastUpdatedAt,
  lastUpdatedByName,
}: {
  risks: RiskRecordRow[];
  opportunities: OpportunityRecordRow[];
  employees: { id: string; name: string }[];
  canManage: boolean;
  lastUpdatedAt: Date | null;
  lastUpdatedByName: string | null;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"dashboard" | "riscos" | "oportunidades">("dashboard");

  const [creatingRisk, setCreatingRisk] = useState(false);
  const [editingRisk, setEditingRisk] = useState<RiskRecordRow | null>(null);
  const [riskForm, setRiskForm] = useState(emptyRiskForm);

  const [creatingOpp, setCreatingOpp] = useState(false);
  const [editingOpp, setEditingOpp] = useState<OpportunityRecordRow | null>(null);
  const [oppForm, setOppForm] = useState(emptyOpportunityForm);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openEditRisk(r: RiskRecordRow) {
    setRiskForm({
      event: r.event,
      cause: r.cause ?? "",
      gravity: String(r.gravity),
      urgency: String(r.urgency),
      tendency: String(r.tendency),
      mitigationAction: r.mitigationAction ?? "",
      responsibleId: r.responsibleId ?? "",
      deadline: r.deadline ? String(r.deadline).slice(0, 10) : "",
      status: r.status,
      effectivenessMethod: r.effectivenessMethod ?? "",
      effectivenessResult: r.effectivenessResult ?? "",
    });
    setEditingRisk(r);
  }

  function openEditOpp(o: OpportunityRecordRow) {
    setOppForm({
      title: o.title,
      expectedGain: o.expectedGain ?? "",
      implementationPlan: o.implementationPlan ?? "",
      actionPlanDetail: o.actionPlanDetail ?? "",
      technicalViability: String(o.technicalViability),
      financialViability: String(o.financialViability),
      sgImpact: String(o.sgImpact),
      responsibleId: o.responsibleId ?? "",
      status: o.status,
    });
    setEditingOpp(o);
  }

  async function handleSubmitRisk() {
    setSaving(true);
    setError(null);
    const url = editingRisk ? `/api/workflow/risk-records/${editingRisk.id}` : "/api/workflow/risk-records";
    const res = await fetch(url, { method: editingRisk ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(riskForm) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    setCreatingRisk(false);
    setEditingRisk(null);
    router.refresh();
  }

  async function handleSubmitOpp() {
    setSaving(true);
    setError(null);
    const url = editingOpp ? `/api/workflow/opportunity-records/${editingOpp.id}` : "/api/workflow/opportunity-records";
    const res = await fetch(url, { method: editingOpp ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(oppForm) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    setCreatingOpp(false);
    setEditingOpp(null);
    router.refresh();
  }

  async function handleDeleteRisk(r: RiskRecordRow) {
    if (!confirm(`Remover o risco ${r.code}?`)) return;
    await fetch(`/api/workflow/risk-records/${r.id}`, { method: "DELETE" });
    router.refresh();
  }

  async function handleDeleteOpp(o: OpportunityRecordRow) {
    if (!confirm(`Remover a oportunidade ${o.code}?`)) return;
    await fetch(`/api/workflow/opportunity-records/${o.id}`, { method: "DELETE" });
    router.refresh();
  }

  const riskOpen = creatingRisk || Boolean(editingRisk);
  const oppOpen = creatingOpp || Boolean(editingOpp);

  // Painel 1 (Dashboard): "Status das Ações" soma Riscos (Status Atual) + Oportunidades (Status).
  const statusLabels = ["NAO_INICIADO", "EM_ANDAMENTO", "CONCLUIDO", "CONTINUO"];
  const statusRows = statusLabels.map((s) => ({
    label: RISK_ACTION_STATUS_LABELS[s],
    count: risks.filter((r) => r.status === s).length + opportunities.filter((o) => o.status === s).length,
  }));
  const riskLevelRows = Object.keys(RISK_LEVEL_LABELS).map((l) => ({ label: RISK_LEVEL_LABELS[l], count: risks.filter((r) => r.riskLevel === l).length }));
  const effectivenessRows = Object.keys(RISK_EFFECTIVENESS_RESULT_LABELS).map((e) => ({
    label: RISK_EFFECTIVENESS_RESULT_LABELS[e],
    count: risks.filter((r) => r.effectivenessResult === e).length,
  }));
  const priorityRows = Object.keys(OPPORTUNITY_PRIORITY_LABELS).map((p) => ({ label: OPPORTUNITY_PRIORITY_LABELS[p], count: opportunities.filter((o) => o.priority === p).length }));
  const oppStatusRows = Object.keys(OPPORTUNITY_STATUS_LABELS).map((s) => ({ label: OPPORTUNITY_STATUS_LABELS[s], count: opportunities.filter((o) => o.status === s).length }));

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-1 gap-3 flex-wrap">
        <h2 className="text-sm font-semibold text-gray-800">Risco e Oportunidades</h2>
      </div>
      <SectionUpdatedBadge updatedAt={lastUpdatedAt} updatedByName={lastUpdatedByName} />

      <div className="flex gap-2 my-4">
        <button onClick={() => setTab("dashboard")} className={clsx("px-3 py-1.5 rounded-md text-xs font-medium", tab === "dashboard" ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600")}>
          Painel Gerencial
        </button>
        <button onClick={() => setTab("riscos")} className={clsx("px-3 py-1.5 rounded-md text-xs font-medium", tab === "riscos" ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600")}>
          Gestão de Riscos
        </button>
        <button onClick={() => setTab("oportunidades")} className={clsx("px-3 py-1.5 rounded-md text-xs font-medium", tab === "oportunidades" ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600")}>
          Oportunidades
        </button>
      </div>

      {tab === "dashboard" && (
        <div className="space-y-5">
          <div>
            <p className="text-xs font-semibold text-gray-700 mb-2">Gestão de Riscos e Eficácia</p>
            <div className="grid sm:grid-cols-3 gap-3">
              <StatTable title="Status das Ações" rows={statusRows} />
              <StatTable title="Nível de Criticidade" rows={riskLevelRows} />
              <StatTable title="Resultado de Eficácia" rows={effectivenessRows} />
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-700 mb-2">Oportunidades</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <StatTable title="Métricas de Oportunidades (Prioridade)" rows={priorityRows} />
              <StatTable title="Status de Implementação" rows={oppStatusRows} />
            </div>
          </div>
        </div>
      )}

      {tab === "riscos" && (
        <div>
          <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
            <SearchInput placeholder="Buscar por código, evento ou causa..." />
            {canManage && (
              <button
                className="btn-primary text-sm"
                onClick={() => {
                  setRiskForm(emptyRiskForm);
                  setCreatingRisk(true);
                }}
              >
                Novo Risco
              </button>
            )}
          </div>

          <details className="mb-3 text-xs text-gray-500">
            <summary className="cursor-pointer text-brand-600">Como pontuar a Matriz GUT</summary>
            <p className="mt-1">
              Pontuação Total = Gravidade (G) × Urgência (U) × Tendência (T), cada uma de 1 a 5. Mínimo 1 ponto, máximo 125. Nível de risco calculado automaticamente: ≥ 50 Crítico, ≥ 20 Médio, abaixo disso Baixo.
            </p>
          </details>

          {risks.length === 0 ? (
            <EmptyState title="Nenhum risco mapeado" />
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Risco Técnico</th>
                    <th>G/U/T</th>
                    <th>GUT / Nível</th>
                    <th>Responsável</th>
                    <th>Prazo</th>
                    <th>Status</th>
                    <th>Eficácia</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {risks.map((r) => (
                    <tr key={r.id}>
                      <td className="font-medium text-gray-800">{r.code}</td>
                      <td className="max-w-xs truncate" title={r.event}>
                        {r.event}
                      </td>
                      <td className="whitespace-nowrap">
                        {r.gravity}/{r.urgency}/{r.tendency}
                      </td>
                      <td>
                        <Badge className={RISK_LEVEL_COLORS[r.riskLevel]}>
                          {r.gutTotal} · {RISK_LEVEL_LABELS[r.riskLevel]}
                        </Badge>
                      </td>
                      <td>{r.responsible?.name ?? "-"}</td>
                      <td>{r.deadline ? formatDate(r.deadline) : "-"}</td>
                      <td>{RISK_ACTION_STATUS_LABELS[r.status]}</td>
                      <td>{r.effectivenessResult ? RISK_EFFECTIVENESS_RESULT_LABELS[r.effectivenessResult] : "-"}</td>
                      <td className="whitespace-nowrap">
                        {canManage && (
                          <>
                            <button className="text-brand-600 hover:underline text-xs mr-2" onClick={() => openEditRisk(r)}>
                              Editar
                            </button>
                            <button className="text-red-600 hover:underline text-xs" onClick={() => handleDeleteRisk(r)}>
                              Remover
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "oportunidades" && (
        <div>
          <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
            <SearchInput placeholder="Buscar por código ou oportunidade..." />
            {canManage && (
              <button
                className="btn-primary text-sm"
                onClick={() => {
                  setOppForm(emptyOpportunityForm);
                  setCreatingOpp(true);
                }}
              >
                Nova Oportunidade
              </button>
            )}
          </div>

          <details className="mb-3 text-xs text-gray-500">
            <summary className="cursor-pointer text-brand-600">Como pontuar a prioridade</summary>
            <p className="mt-1">
              Score Total = Viabilidade Técnica (VT) + Viabilidade Financeira (VF) + Impacto no SG (I), cada uma de 1 a 5 (1 = muito difícil/baixo impacto, 5 = muito fácil/altíssimo impacto). Mínimo 3, máximo 15. Prioridade calculada
              automaticamente: ≥ 12 Alta, ≥ 8 Média, abaixo disso Baixa.
            </p>
          </details>

          {opportunities.length === 0 ? (
            <EmptyState title="Nenhuma oportunidade mapeada" />
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Oportunidade</th>
                    <th>VT/VF/I</th>
                    <th>Score / Prioridade</th>
                    <th>Responsável</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {opportunities.map((o) => (
                    <tr key={o.id}>
                      <td className="font-medium text-gray-800">{o.code}</td>
                      <td className="max-w-xs truncate" title={o.title}>
                        {o.title}
                      </td>
                      <td className="whitespace-nowrap">
                        {o.technicalViability}/{o.financialViability}/{o.sgImpact}
                      </td>
                      <td>
                        <Badge className={OPPORTUNITY_PRIORITY_COLORS[o.priority]}>
                          {o.score} · {OPPORTUNITY_PRIORITY_LABELS[o.priority]}
                        </Badge>
                      </td>
                      <td>{o.responsible?.name ?? "-"}</td>
                      <td>{OPPORTUNITY_STATUS_LABELS[o.status]}</td>
                      <td className="whitespace-nowrap">
                        {canManage && (
                          <>
                            <button className="text-brand-600 hover:underline text-xs mr-2" onClick={() => openEditOpp(o)}>
                              Editar
                            </button>
                            <button className="text-red-600 hover:underline text-xs" onClick={() => handleDeleteOpp(o)}>
                              Remover
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {riskOpen && (
        <Modal title={editingRisk ? `Editar ${editingRisk.code}` : "Novo Risco"} onClose={() => (setCreatingRisk(false), setEditingRisk(null))}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Risco Técnico (Evento Indesejado)" required>
              <textarea className="input" rows={2} value={riskForm.event} onChange={(e) => setRiskForm((f) => ({ ...f, event: e.target.value }))} />
            </Field>
            <Field label="Causa">
              <textarea className="input" rows={2} value={riskForm.cause} onChange={(e) => setRiskForm((f) => ({ ...f, cause: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <ScaleSelect label="Gravidade (G)" value={riskForm.gravity} onChange={(v) => setRiskForm((f) => ({ ...f, gravity: v }))} />
              <ScaleSelect label="Urgência (U)" value={riskForm.urgency} onChange={(v) => setRiskForm((f) => ({ ...f, urgency: v }))} />
              <ScaleSelect label="Tendência (T)" value={riskForm.tendency} onChange={(v) => setRiskForm((f) => ({ ...f, tendency: v }))} />
            </div>
            <Field label="Ação Mitigadora Proposta">
              <textarea className="input" rows={2} value={riskForm.mitigationAction} onChange={(e) => setRiskForm((f) => ({ ...f, mitigationAction: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Responsável">
                <select className="input" value={riskForm.responsibleId} onChange={(e) => setRiskForm((f) => ({ ...f, responsibleId: e.target.value }))}>
                  <option value="">-</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Prazo Limite">
                <input type="date" className="input" value={riskForm.deadline} onChange={(e) => setRiskForm((f) => ({ ...f, deadline: e.target.value }))} />
              </Field>
            </div>
            <Field label="Status Atual">
              <select className="input" value={riskForm.status} onChange={(e) => setRiskForm((f) => ({ ...f, status: e.target.value }))}>
                {Object.entries(RISK_ACTION_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Método de Avaliação de Eficácia">
              <textarea className="input" rows={2} value={riskForm.effectivenessMethod} onChange={(e) => setRiskForm((f) => ({ ...f, effectivenessMethod: e.target.value }))} />
            </Field>
            <Field label="Resultado da Eficácia">
              <select className="input" value={riskForm.effectivenessResult} onChange={(e) => setRiskForm((f) => ({ ...f, effectivenessResult: e.target.value }))}>
                <option value="">-</option>
                {Object.entries(RISK_EFFECTIVENESS_RESULT_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleSubmitRisk}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}

      {oppOpen && (
        <Modal title={editingOpp ? `Editar ${editingOpp.code}` : "Nova Oportunidade"} onClose={() => (setCreatingOpp(false), setEditingOpp(null))}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Oportunidade Identificada" required>
              <textarea className="input" rows={2} value={oppForm.title} onChange={(e) => setOppForm((f) => ({ ...f, title: e.target.value }))} />
            </Field>
            <Field label="Ganho Técnico/Operacional Esperado">
              <textarea className="input" rows={2} value={oppForm.expectedGain} onChange={(e) => setOppForm((f) => ({ ...f, expectedGain: e.target.value }))} />
            </Field>
            <Field label="Plano de Ação para Implementar">
              <textarea className="input" rows={2} value={oppForm.implementationPlan} onChange={(e) => setOppForm((f) => ({ ...f, implementationPlan: e.target.value }))} />
            </Field>
            <Field label="Plano de Ação (detalhamento)">
              <textarea className="input" rows={2} value={oppForm.actionPlanDetail} onChange={(e) => setOppForm((f) => ({ ...f, actionPlanDetail: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <ScaleSelect label="Viabilidade Técnica (VT)" value={oppForm.technicalViability} onChange={(v) => setOppForm((f) => ({ ...f, technicalViability: v }))} />
              <ScaleSelect label="Viabilidade Financeira (VF)" value={oppForm.financialViability} onChange={(v) => setOppForm((f) => ({ ...f, financialViability: v }))} />
              <ScaleSelect label="Impacto no SG (I)" value={oppForm.sgImpact} onChange={(v) => setOppForm((f) => ({ ...f, sgImpact: v }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Responsável">
                <select className="input" value={oppForm.responsibleId} onChange={(e) => setOppForm((f) => ({ ...f, responsibleId: e.target.value }))}>
                  <option value="">-</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Status">
                <select className="input" value={oppForm.status} onChange={(e) => setOppForm((f) => ({ ...f, status: e.target.value }))}>
                  {Object.entries(OPPORTUNITY_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <button className="btn-primary w-full" disabled={saving} onClick={handleSubmitOpp}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
