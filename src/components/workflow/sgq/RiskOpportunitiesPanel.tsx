"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { JsonRowsEditor } from "@/components/workflow/JsonRowsEditor";
import { RISK_OPPORTUNITY_TYPE_LABELS, RISK_AREA_LABELS, riskCriticality } from "@/lib/format";

export interface RiskOpportunityRow {
  id: string;
  code: string;
  type: string;
  area: string;
  process: string | null;
  description: string;
  probability: number;
  impact: number;
  actionPlan: unknown;
  residualProbability: number | null;
  residualImpact: number | null;
}

const emptyForm = { type: "RISCO", area: "SISTEMA_GESTAO", process: "", description: "", probability: "3", impact: "3", actionPlan: [] as Record<string, string>[] };

const HEATMAP_COLORS: Record<number, string> = {
  1: "bg-green-200",
  2: "bg-green-300",
  3: "bg-yellow-200",
  4: "bg-yellow-300",
  5: "bg-orange-200",
  6: "bg-orange-300",
  7: "bg-orange-400",
  8: "bg-red-300",
  9: "bg-red-400",
};

export function RiskOpportunitiesPanel({ risks, canManage }: { risks: RiskOpportunityRow[]; canManage: boolean }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<RiskOpportunityRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [reassessing, setReassessing] = useState<RiskOpportunityRow | null>(null);
  const [reassessForm, setReassessForm] = useState({ residualProbability: "3", residualImpact: "3" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalRisks = risks.filter((r) => r.type === "RISCO").length;
  const totalOpportunities = risks.filter((r) => r.type === "OPORTUNIDADE").length;
  const criticalHigh = risks.filter((r) => riskCriticality(r.probability, r.impact).value >= 10).length;
  const actionsConcluded = risks.reduce((acc, r) => {
    const plan = (r.actionPlan as { status?: string }[]) ?? [];
    return acc + plan.filter((p) => p.status === "Implementado").length;
  }, 0);

  const byArea = Object.keys(RISK_AREA_LABELS).map((area) => ({ area, count: risks.filter((r) => r.area === area).length }));
  const maxByArea = Math.max(1, ...byArea.map((b) => b.count));

  function openEdit(r: RiskOpportunityRow) {
    setForm({
      type: r.type,
      area: r.area,
      process: r.process ?? "",
      description: r.description,
      probability: String(r.probability),
      impact: String(r.impact),
      actionPlan: (r.actionPlan as Record<string, string>[]) ?? [],
    });
    setEditing(r);
  }

  async function handleSubmit() {
    setSaving(true);
    setError(null);
    const payload = { ...form, probability: Number(form.probability), impact: Number(form.impact) };
    const url = editing ? `/api/workflow/risk-opportunities/${editing.id}` : "/api/workflow/risk-opportunities";
    const res = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    setCreating(false);
    setEditing(null);
    router.refresh();
  }

  async function handleReassess() {
    if (!reassessing) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/risk-opportunities/${reassessing.id}/reassess`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ residualProbability: Number(reassessForm.residualProbability), residualImpact: Number(reassessForm.residualImpact) }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    setReassessing(null);
    router.refresh();
  }

  const open = creating || Boolean(editing);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-sm font-semibold text-gray-800">Risco e Oportunidades</h2>
        {canManage && (
          <button
            className="btn-primary text-sm"
            onClick={() => {
              setForm(emptyForm);
              setCreating(true);
            }}
          >
            Novo item
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div className="border border-gray-200 rounded-md p-3 text-center">
          <p className="text-xs text-gray-500">Riscos mapeados</p>
          <p className="text-xl font-semibold text-gray-800">{totalRisks}</p>
        </div>
        <div className="border border-gray-200 rounded-md p-3 text-center">
          <p className="text-xs text-gray-500">Críticos/altos em aberto</p>
          <p className="text-xl font-semibold text-red-600">{criticalHigh}</p>
        </div>
        <div className="border border-gray-200 rounded-md p-3 text-center">
          <p className="text-xs text-gray-500">Oportunidades</p>
          <p className="text-xl font-semibold text-gray-800">{totalOpportunities}</p>
        </div>
        <div className="border border-gray-200 rounded-md p-3 text-center">
          <p className="text-xs text-gray-500">Ações concluídas</p>
          <p className="text-xl font-semibold text-green-700">{actionsConcluded}</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5 mb-5">
        <div>
          <p className="text-xs font-medium text-gray-600 mb-2">Mapa de Calor (Probabilidade × Impacto)</p>
          <div className="inline-grid grid-cols-5 gap-0.5">
            {[5, 4, 3, 2, 1].map((p) =>
              [1, 2, 3, 4, 5].map((i) => {
                const value = p * i;
                const count = risks.filter((r) => r.probability === p && r.impact === i).length;
                return (
                  <div key={`${p}-${i}`} className={`w-10 h-10 flex items-center justify-center text-xs font-semibold text-gray-700 ${HEATMAP_COLORS[Math.min(9, Math.ceil(value / 2.8))] ?? "bg-gray-100"}`} title={`P${p} x I${i} = ${value}`}>
                    {count > 0 ? count : ""}
                  </div>
                );
              }),
            )}
          </div>
        </div>
        <div>
          <p className="text-xs font-medium text-gray-600 mb-2">Por Área</p>
          <div className="space-y-1.5">
            {byArea.map((b) => (
              <div key={b.area} className="flex items-center gap-2 text-xs">
                <span className="w-32 shrink-0 text-gray-600">{RISK_AREA_LABELS[b.area]}</span>
                <div className="flex-1 bg-gray-100 rounded h-3">
                  <div className="bg-brand-600 h-3 rounded" style={{ width: `${(b.count / maxByArea) * 100}%` }} />
                </div>
                <span className="w-5 text-gray-700">{b.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-3">
        <SearchInput placeholder="Buscar por código ou descrição..." />
      </div>

      {risks.length === 0 ? (
        <EmptyState title="Nenhum item mapeado" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Tipo</th>
                <th>Área</th>
                <th>Descrição</th>
                <th>Criticidade</th>
                <th>Residual</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {risks.map((r) => {
                const crit = riskCriticality(r.probability, r.impact);
                const residual = r.residualProbability && r.residualImpact ? riskCriticality(r.residualProbability, r.residualImpact) : null;
                return (
                  <tr key={r.id}>
                    <td className="font-medium text-gray-800">{r.code}</td>
                    <td>{RISK_OPPORTUNITY_TYPE_LABELS[r.type]}</td>
                    <td>{RISK_AREA_LABELS[r.area]}</td>
                    <td className="max-w-xs truncate">{r.description}</td>
                    <td>
                      <Badge className={crit.color}>
                        {crit.value} · {crit.label}
                      </Badge>
                    </td>
                    <td>{residual ? <Badge className={residual.color}>{residual.value} · {residual.label}</Badge> : "-"}</td>
                    <td className="whitespace-nowrap">
                      {canManage && (
                        <>
                          <button className="text-brand-600 hover:underline text-xs mr-2" onClick={() => openEdit(r)}>
                            Editar
                          </button>
                          <button
                            className="text-brand-600 hover:underline text-xs"
                            onClick={() => {
                              setReassessForm({ residualProbability: String(r.probability), residualImpact: String(r.impact) });
                              setReassessing(r);
                            }}
                          >
                            Reavaliar
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <Modal title={editing ? "Editar item" : "Novo Risco/Oportunidade"} onClose={() => (setCreating(false), setEditing(null))}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tipo" required>
                <select className="input" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
                  {Object.entries(RISK_OPPORTUNITY_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Área" required>
                <select className="input" value={form.area} onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}>
                  {Object.entries(RISK_AREA_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Processo">
              <input className="input" value={form.process} onChange={(e) => setForm((f) => ({ ...f, process: e.target.value }))} />
            </Field>
            <Field label="Descrição" required>
              <textarea className="input" rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Probabilidade (1-5)" required>
                <select className="input" value={form.probability} onChange={(e) => setForm((f) => ({ ...f, probability: e.target.value }))}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Impacto (1-5)" required>
                <select className="input" value={form.impact} onChange={(e) => setForm((f) => ({ ...f, impact: e.target.value }))}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Plano de ação">
              <JsonRowsEditor
                columns={[
                  { key: "action", label: "Ação" },
                  { key: "responsible", label: "Responsável" },
                  { key: "deadline", label: "Prazo", type: "date" },
                  { key: "status", label: "Status", type: "select", options: [{ value: "Pendente", label: "Pendente" }, { value: "Em Andamento", label: "Em Andamento" }, { value: "Implementado", label: "Implementado" }, { value: "Monitorando", label: "Monitorando" }] },
                ]}
                rows={form.actionPlan}
                onChange={(rows) => setForm((f) => ({ ...f, actionPlan: rows as typeof f.actionPlan }))}
              />
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleSubmit}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}

      {reassessing && (
        <Modal title={`Reavaliar ${reassessing.code}`} onClose={() => setReassessing(null)}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Probabilidade residual">
                <select className="input" value={reassessForm.residualProbability} onChange={(e) => setReassessForm((f) => ({ ...f, residualProbability: e.target.value }))}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Impacto residual">
                <select className="input" value={reassessForm.residualImpact} onChange={(e) => setReassessForm((f) => ({ ...f, residualImpact: e.target.value }))}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <button className="btn-primary w-full" disabled={saving} onClick={handleReassess}>
              {saving ? "Salvando..." : "Salvar reavaliação"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
