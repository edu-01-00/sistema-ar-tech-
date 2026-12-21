"use client";

import { useEffect, useState } from "react";

const CRITERIA: { key: "ratingQuality" | "ratingDeadline" | "ratingService" | "ratingReport"; label: string }[] = [
  { key: "ratingQuality", label: "Qualidade do serviço prestado" },
  { key: "ratingDeadline", label: "Cumprimento de prazos" },
  { key: "ratingService", label: "Atendimento" },
  { key: "ratingReport", label: "Clareza do relatório final" },
];

export default function PublicSatisfactionSurveyPage({ params }: { params: { token: string } }) {
  const [loading, setLoading] = useState(true);
  const [survey, setSurvey] = useState<{ code: string; status: string; clientName: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState("");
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
    if (CRITERIA.some((c) => !ratings[c.key])) {
      setError("Avalie todos os critérios antes de enviar.");
      return;
    }
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/public/satisfaction-surveys/${params.token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...ratings, comments }),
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
              {CRITERIA.map((c) => (
                <div key={c.key}>
                  <label className="label">{c.label}</label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRatings((r) => ({ ...r, [c.key]: n }))}
                        className={`text-2xl ${ratings[c.key] >= n ? "text-amber-400" : "text-gray-300"}`}
                        aria-label={`${n} estrelas`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div>
                <label className="label">Comentários (opcional)</label>
                <textarea className="input" rows={3} value={comments} onChange={(e) => setComments(e.target.value)} />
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
