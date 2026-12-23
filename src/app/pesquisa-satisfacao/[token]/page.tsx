"use client";

import { useEffect, useState } from "react";
import { SATISFACTION_SCALE_LABELS, REFERRAL_SOURCE_LABELS } from "@/lib/format";
import { SATISFACTION_QUESTIONS, SATISFACTION_SCALE, REFERRAL_SOURCE_OPTIONS } from "@/lib/validations/workflow-sgq";

const emptyAnswers: Record<string, string> = Object.fromEntries(SATISFACTION_QUESTIONS.map((q) => [q.key, ""]));

export default function PublicSatisfactionSurveyPage({ params }: { params: { token: string } }) {
  const [loading, setLoading] = useState(true);
  const [survey, setSurvey] = useState<{ code: string; status: string; clientName: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>(emptyAnswers);
  const [referralSourceOther, setReferralSourceOther] = useState("");
  const [complaintsText, setComplaintsText] = useState("");
  const [suggestionsText, setSuggestionsText] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/public/satisfaction-surveys/${params.token}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Não foi possível carregar a pesquisa.");
        }
        return res.json();
      })
      .then((data) => setSurvey(data.survey))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params.token]);

  async function handleSubmit() {
    if (SATISFACTION_QUESTIONS.some((q) => !answers[q.key])) {
      setError("Responda todas as perguntas antes de enviar.");
      return;
    }
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/public/satisfaction-surveys/${params.token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...answers, referralSourceOther, complaintsText, suggestionsText }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível enviar sua resposta.");
      return;
    }
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="card w-full max-w-lg p-6">
        <h1 className="text-lg font-semibold text-gray-900 mb-1">Pesquisa de Satisfação — AirTech</h1>
        {loading && <p className="text-sm text-gray-500">Carregando...</p>}
        {!loading && error && !submitted && <p className="text-sm text-red-600">{error}</p>}
        {!loading && survey && !submitted && survey.status !== "RESPONDIDA" && (
          <>
            <p className="text-sm text-gray-500 mb-5">
              Olá, {survey.clientName}. Sua opinião é muito importante para a melhoria contínua dos nossos serviços.
            </p>
            <div className="space-y-4">
              {SATISFACTION_QUESTIONS.map((q) => (
                <div key={q.key}>
                  <label className="label">{q.label}</label>
                  {q.type === "referral" ? (
                    <>
                      <select className="input" value={answers[q.key]} onChange={(e) => setAnswers((a) => ({ ...a, [q.key]: e.target.value }))}>
                        <option value="">Selecione...</option>
                        {REFERRAL_SOURCE_OPTIONS.map((k) => (
                          <option key={k} value={k}>
                            {REFERRAL_SOURCE_LABELS[k]}
                          </option>
                        ))}
                      </select>
                      {answers[q.key] === "OUTRO" && (
                        <input className="input mt-2" placeholder="Qual?" value={referralSourceOther} onChange={(e) => setReferralSourceOther(e.target.value)} />
                      )}
                    </>
                  ) : (
                    <select className="input" value={answers[q.key]} onChange={(e) => setAnswers((a) => ({ ...a, [q.key]: e.target.value }))}>
                      <option value="">Selecione...</option>
                      {SATISFACTION_SCALE.map((s) => (
                        <option key={s} value={s}>
                          {SATISFACTION_SCALE_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              ))}
              <div>
                <label className="label">Reclamações (opcional)</label>
                <textarea className="input" rows={2} value={complaintsText} onChange={(e) => setComplaintsText(e.target.value)} />
              </div>
              <div>
                <label className="label">Sugestões (opcional)</label>
                <textarea className="input" rows={2} value={suggestionsText} onChange={(e) => setSuggestionsText(e.target.value)} />
              </div>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button className="btn-primary w-full" disabled={saving} onClick={handleSubmit}>
                {saving ? "Enviando..." : "Enviar resposta"}
              </button>
            </div>
          </>
        )}
        {!loading && survey?.status === "RESPONDIDA" && !submitted && <p className="text-sm text-gray-600">Esta pesquisa já foi respondida. Obrigado!</p>}
        {submitted && <p className="text-sm text-green-700">Resposta enviada com sucesso. Agradecemos sua avaliação!</p>}
      </div>
    </div>
  );
}
