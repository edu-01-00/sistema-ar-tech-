"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { SATISFACTION_SURVEY_STATUS_LABELS, SATISFACTION_SURVEY_STATUS_COLORS } from "@/lib/format";

export interface SatisfactionSurveyRow {
  id: string;
  code: string;
  status: string;
  responseToken: string | null;
  client: { corporateName: string; tradeName: string | null };
  proposal?: { code: string } | null;
  ratingQuality: number | null;
  ratingDeadline: number | null;
  ratingService: number | null;
  ratingReport: number | null;
  comments: string | null;
}

export function SatisfactionSurveysPanel({
  surveys,
  clients,
  canManage,
}: {
  surveys: SatisfactionSurveyRow[];
  clients: { id: string; corporateName: string }[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [clientId, setClientId] = useState("");
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [ratings, setRatings] = useState({ ratingQuality: "5", ratingDeadline: "5", ratingService: "5", ratingReport: "5", comments: "" });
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
    const res = await fetch(`/api/workflow/satisfaction-surveys/${respondingId}/respond`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ratings) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível registrar a resposta.");
      return;
    }
    setRespondingId(null);
    router.refresh();
  }

  function averageRating(s: SatisfactionSurveyRow): number | null {
    const values = [s.ratingQuality, s.ratingDeadline, s.ratingService, s.ratingReport].filter((v): v is number => v != null);
    if (values.length === 0) return null;
    return values.reduce((a, b) => a + b, 0) / values.length;
  }

  const responded = surveys.filter((s) => s.status === "RESPONDIDA");
  const avgOverall = responded.length ? responded.reduce((acc, s) => acc + (averageRating(s) ?? 0), 0) / responded.length : null;
  const satisfiedPct = responded.length ? (responded.filter((s) => (averageRating(s) ?? 0) >= 4).length / responded.length) * 100 : null;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-sm font-semibold text-gray-800">Pesquisa de Satisfação</h2>
        {canManage && (
          <button className="btn-primary text-sm" onClick={() => setCreating(true)}>
            Nova pesquisa
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="border border-gray-200 rounded-md p-3 text-center">
          <p className="text-xs text-gray-500">Média geral</p>
          <p className="text-xl font-semibold text-gray-800">{avgOverall != null ? avgOverall.toFixed(1) : "-"}</p>
        </div>
        <div className="border border-gray-200 rounded-md p-3 text-center">
          <p className="text-xs text-gray-500">% clientes satisfeitos</p>
          <p className="text-xl font-semibold text-gray-800">{satisfiedPct != null ? `${satisfiedPct.toFixed(0)}%` : "-"}</p>
        </div>
        <div className="border border-gray-200 rounded-md p-3 text-center">
          <p className="text-xs text-gray-500">Total respondidas</p>
          <p className="text-xl font-semibold text-gray-800">{responded.length}</p>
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
                <th>Média</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {surveys.map((s) => {
                const avg = averageRating(s);
                return (
                  <tr key={s.id}>
                    <td className="font-medium text-gray-800">{s.code}</td>
                    <td>{s.client.tradeName || s.client.corporateName}</td>
                    <td>
                      <Badge className={SATISFACTION_SURVEY_STATUS_COLORS[s.status]}>{SATISFACTION_SURVEY_STATUS_LABELS[s.status]}</Badge>
                    </td>
                    <td>{avg != null ? avg.toFixed(1) : "-"}</td>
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
                            setRespondingId(s.id);
                            setError(null);
                          }}
                        >
                          Registrar Resposta Manual
                        </button>
                      )}
                      {s.status === "RESPONDIDA" && avg != null && avg < 3 && (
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
            {[
              { key: "ratingQuality", label: "Qualidade do serviço" },
              { key: "ratingDeadline", label: "Cumprimento de prazos" },
              { key: "ratingService", label: "Atendimento" },
              { key: "ratingReport", label: "Clareza do relatório" },
            ].map((c) => (
              <Field key={c.key} label={c.label}>
                <select className="input" value={ratings[c.key as keyof typeof ratings]} onChange={(e) => setRatings((r) => ({ ...r, [c.key]: e.target.value }))}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
            ))}
            <Field label="Comentários">
              <textarea className="input" rows={2} value={ratings.comments} onChange={(e) => setRatings((r) => ({ ...r, comments: e.target.value }))} />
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
