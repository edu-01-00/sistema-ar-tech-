"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { SectionUpdatedBadge } from "@/components/workflow/SectionUpdatedBadge";
import { SATISFACTION_SURVEY_STATUS_LABELS, SATISFACTION_SURVEY_STATUS_COLORS, SATISFACTION_SCALE_LABELS, REFERRAL_SOURCE_LABELS } from "@/lib/format";
import { SATISFACTION_QUESTIONS, SATISFACTION_SCALE, REFERRAL_SOURCE_OPTIONS } from "@/lib/validations/workflow-sgq";

export interface SatisfactionSurveyRow {
  id: string;
  code: string;
  status: string;
  responseToken: string | null;
  client: { corporateName: string; tradeName: string | null };
  proposal?: { code: string } | null;
  responses: unknown;
  complaintsText: string | null;
  suggestionsText: string | null;
}

type Responses = Record<string, string> & { referralSource?: string; referralSourceOther?: string };

const SCALE_WEIGHT: Record<string, number> = { MUITO_SATISFEITO: 5, SATISFEITO: 4, REGULAR: 3, INSATISFEITO: 2, MUITO_INSATISFEITO: 1 };
const SCALE_COLORS: Record<string, string> = {
  MUITO_SATISFEITO: "#16a34a",
  SATISFEITO: "#4ade80",
  REGULAR: "#facc15",
  INSATISFEITO: "#fb923c",
  MUITO_INSATISFEITO: "#ef4444",
};

function surveyIndex(responses: Responses | null): number | null {
  if (!responses) return null;
  const values = SATISFACTION_QUESTIONS.filter((q) => q.type === "scale")
    .map((q) => SCALE_WEIGHT[responses[q.key] as string])
    .filter((v): v is number => Number.isFinite(v));
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function PieChart({ counts }: { counts: Record<string, number> }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (total === 0) return <p className="text-xs text-gray-400">Sem respostas suficientes para o gráfico.</p>;
  let cumulative = 0;
  const radius = 60;
  const cx = 70;
  const cy = 70;
  const slices = SATISFACTION_SCALE.map((key) => {
    const value = counts[key] ?? 0;
    if (value === 0) return null;
    const startAngle = (cumulative / total) * 2 * Math.PI;
    cumulative += value;
    const endAngle = (cumulative / total) * 2 * Math.PI;
    const x1 = cx + radius * Math.sin(startAngle);
    const y1 = cy - radius * Math.cos(startAngle);
    const x2 = cx + radius * Math.sin(endAngle);
    const y2 = cy - radius * Math.cos(endAngle);
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
    return <path key={key} d={`M${cx},${cy} L${x1},${y1} A${radius},${radius} 0 ${largeArc} 1 ${x2},${y2} Z`} fill={SCALE_COLORS[key]} />;
  });
  return (
    <div className="flex items-center gap-4">
      <svg width={140} height={140} viewBox="0 0 140 140">
        {slices}
      </svg>
      <ul className="text-xs space-y-1">
        {SATISFACTION_SCALE.map((key) => (
          <li key={key} className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: SCALE_COLORS[key] }} />
            {SATISFACTION_SCALE_LABELS[key]}: {counts[key] ?? 0}
          </li>
        ))}
      </ul>
    </div>
  );
}

const emptyResponses: Record<string, string> = Object.fromEntries(SATISFACTION_QUESTIONS.map((q) => [q.key, q.type === "scale" ? "SATISFEITO" : "SITE"]));

export function SatisfactionSurveysPanel({
  surveys,
  clients,
  canManage,
  lastUpdatedAt,
  lastUpdatedByName,
}: {
  surveys: SatisfactionSurveyRow[];
  clients: { id: string; corporateName: string }[];
  canManage: boolean;
  lastUpdatedAt: string | Date | null;
  lastUpdatedByName: string | null;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [clientId, setClientId] = useState("");
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [responseForm, setResponseForm] = useState<Record<string, string>>({ ...emptyResponses, referralSourceOther: "", complaintsText: "", suggestionsText: "" });
  const [linkFor, setLinkFor] = useState<SatisfactionSurveyRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/workflow/satisfaction-surveys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId }) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível criar a pesquisa.");
      return;
    }
    setCreating(false);
    router.refresh();
  }

  async function handleSend(survey: SatisfactionSurveyRow) {
    const res = await fetch(`/api/workflow/satisfaction-surveys/${survey.id}/send`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error ?? "Não foi possível gerar o link.");
      return;
    }
    const data = await res.json();
    setLinkFor(data.survey);
    router.refresh();
  }

  async function handleManualResponse() {
    if (!respondingId) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/satisfaction-surveys/${respondingId}/respond`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(responseForm) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível registrar a resposta.");
      return;
    }
    setRespondingId(null);
    router.refresh();
  }

  const responded = surveys.filter((s) => s.status === "RESPONDIDA");
  const pending = surveys.filter((s) => s.status !== "RESPONDIDA");
  const indices = responded.map((s) => surveyIndex(s.responses as Responses)).filter((v): v is number => v != null);
  const avgOverall = indices.length ? indices.reduce((a, b) => a + b, 0) / indices.length : null;

  const serviceSatisfactionCounts: Record<string, number> = {};
  for (const s of responded) {
    const value = (s.responses as Responses | null)?.serviceSatisfaction;
    if (value) serviceSatisfactionCounts[value] = (serviceSatisfactionCounts[value] ?? 0) + 1;
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Pesquisa de Satisfação</h2>
          <SectionUpdatedBadge updatedAt={lastUpdatedAt} updatedByName={lastUpdatedByName} />
        </div>
        {canManage && (
          <button className="btn-primary text-sm" onClick={() => setCreating(true)}>
            Nova pesquisa
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
        <div className="border border-gray-200 rounded-md p-3">
          <p className="text-xs text-gray-500 mb-2">Grau de satisfação com os serviços fornecidos (respondidas)</p>
          <PieChart counts={serviceSatisfactionCounts} />
        </div>
        <div className="border border-gray-200 rounded-md p-3">
          <p className="text-xs text-gray-500 mb-2">Empresas que ainda não responderam ({pending.length})</p>
          {pending.length === 0 ? (
            <p className="text-xs text-gray-400">Todas as pesquisas enviadas já foram respondidas.</p>
          ) : (
            <ul className="text-xs space-y-1 max-h-32 overflow-y-auto">
              {pending.map((s) => (
                <li key={s.id}>
                  {s.client.tradeName || s.client.corporateName} — <span className="text-gray-400">{SATISFACTION_SURVEY_STATUS_LABELS[s.status]}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-gray-400 mt-2">Índice médio geral: {avgOverall != null ? avgOverall.toFixed(1) : "-"} / 5</p>
        </div>
      </div>

      <div className="mb-4">
        <SearchInput placeholder="Buscar por código ou cliente..." />
      </div>

      {surveys.length === 0 ? (
        <EmptyState title="Nenhuma pesquisa cadastrada" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Cliente</th>
                <th>Status</th>
                <th>Índice</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {surveys.map((s) => {
                const idx = surveyIndex(s.responses as Responses);
                return (
                  <tr key={s.id}>
                    <td className="font-medium text-gray-800">{s.code}</td>
                    <td>{s.client.tradeName || s.client.corporateName}</td>
                    <td>
                      <Badge className={SATISFACTION_SURVEY_STATUS_COLORS[s.status]}>{SATISFACTION_SURVEY_STATUS_LABELS[s.status]}</Badge>
                    </td>
                    <td>{idx != null ? idx.toFixed(1) : "-"}</td>
                    <td className="whitespace-nowrap">
                      {canManage && s.status === "PENDENTE_ENVIO" && (
                        <button className="text-brand-600 hover:underline text-xs mr-2" onClick={() => handleSend(s)}>
                          Gerar Link/Enviar
                        </button>
                      )}
                      {canManage && s.status !== "RESPONDIDA" && (
                        <button
                          className="text-brand-600 hover:underline text-xs mr-2"
                          onClick={() => {
                            setResponseForm({ ...emptyResponses, referralSourceOther: "", complaintsText: "", suggestionsText: "" });
                            setRespondingId(s.id);
                            setError(null);
                          }}
                        >
                          Registrar Resposta Manual
                        </button>
                      )}
                      {s.status === "RESPONDIDA" && idx != null && idx < 3 && (
                        <a href="/workflow?tab=sgq&sub=reclamacao" className="text-red-600 hover:underline text-xs">
                          Abrir Reclamação/Ação
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <Modal title="Nova Pesquisa de Satisfação" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Cliente" required>
              <select className="input" value={clientId} onChange={(e) => setClientId(e.target.value)}>
                <option value="">-</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.corporateName}
                  </option>
                ))}
              </select>
            </Field>
            <button className="btn-primary w-full" disabled={saving || !clientId} onClick={handleCreate}>
              {saving ? "Salvando..." : "Criar"}
            </button>
          </div>
        </Modal>
      )}

      {linkFor && (
        <Modal title="Link de resposta gerado" onClose={() => setLinkFor(null)}>
          <p className="text-sm text-gray-700 mb-2">Envie este link ao cliente para que ele responda a pesquisa:</p>
          <input readOnly className="input text-xs" value={`${typeof window !== "undefined" ? window.location.origin : ""}/pesquisa-satisfacao/${linkFor.responseToken}`} onFocus={(e) => e.target.select()} />
        </Modal>
      )}

      {respondingId && (
        <Modal title="Registrar Resposta Manual" onClose={() => setRespondingId(null)}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Como conheceu a AirTech?">
              <select className="input" value={responseForm.referralSource} onChange={(e) => setResponseForm((f) => ({ ...f, referralSource: e.target.value }))}>
                {REFERRAL_SOURCE_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {REFERRAL_SOURCE_LABELS[k]}
                  </option>
                ))}
              </select>
            </Field>
            {responseForm.referralSource === "OUTRO" && (
              <Field label="Qual?">
                <input className="input" value={responseForm.referralSourceOther} onChange={(e) => setResponseForm((f) => ({ ...f, referralSourceOther: e.target.value }))} />
              </Field>
            )}
            {SATISFACTION_QUESTIONS.filter((q) => q.type === "scale").map((q) => (
              <Field key={q.key} label={q.label}>
                <select className="input" value={responseForm[q.key]} onChange={(e) => setResponseForm((f) => ({ ...f, [q.key]: e.target.value }))}>
                  {SATISFACTION_SCALE.map((s) => (
                    <option key={s} value={s}>
                      {SATISFACTION_SCALE_LABELS[s]}
                    </option>
                  ))}
                </select>
              </Field>
            ))}
            <Field label="Reclamações">
              <textarea className="input" rows={2} value={responseForm.complaintsText} onChange={(e) => setResponseForm((f) => ({ ...f, complaintsText: e.target.value }))} />
            </Field>
            <Field label="Sugestões">
              <textarea className="input" rows={2} value={responseForm.suggestionsText} onChange={(e) => setResponseForm((f) => ({ ...f, suggestionsText: e.target.value }))} />
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleManualResponse}>
              {saving ? "Salvando..." : "Salvar resposta"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
