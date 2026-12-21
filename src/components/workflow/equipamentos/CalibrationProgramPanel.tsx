"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EQUIPMENT_LOCATION_LABELS, calibrationDeadlineStatus, formatDate } from "@/lib/format";

export interface ProgramRow {
  id: string;
  code: string;
  name: string;
  location: string;
  lastCalibrationAt: string | Date | null;
  nextCalibrationAt: string | Date | null;
  status: string;
}

export function CalibrationProgramPanel({ program, employees, canManage }: { program: ProgramRow[]; employees: { id: string; name: string }[]; canManage: boolean }) {
  const router = useRouter();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [review, setReview] = useState<{ opinion: string; reviewerId: string; reviewedAt: string } | null>(null);
  const [loadingReview, setLoadingReview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoadingReview(true);
    fetch(`/api/workflow/equipamentos/program/review?year=${year}`)
      .then((r) => r.json())
      .then((data) => {
        const r = data.review;
        setReview({ opinion: r?.opinion ?? "", reviewerId: r?.reviewerId ?? "", reviewedAt: r?.reviewedAt ? String(r.reviewedAt).slice(0, 10) : "" });
      })
      .finally(() => setLoadingReview(false));
  }, [year]);

  const statuses = useMemo(() => program.map((p) => calibrationDeadlineStatus(p.nextCalibrationAt)), [program]);
  const total = program.length;
  const onTime = statuses.filter((s) => s.label === "No Prazo").length;
  const dueSoon = statuses.filter((s) => s.label.startsWith("Vence em")).length;
  const overdue = statuses.filter((s) => s.label.startsWith("Vencido") || s.label === "Não Calibrado").length;

  async function handleSaveReview() {
    if (!review) return;
    setSaving(true);
    setError(null);
    const res = await fetch("/api/workflow/equipamentos/program/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year: Number(year), opinion: review.opinion, reviewerId: review.reviewerId || null, reviewedAt: review.reviewedAt }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar a análise crítica.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-sm font-semibold text-gray-800">Programa de Calibração</h2>
        <div className="flex items-center gap-2">
          <select className="input max-w-[7rem]" value={year} onChange={(e) => setYear(e.target.value)}>
            {[0, 1, 2].map((offset) => {
              const y = new Date().getFullYear() - offset + 1;
              return (
                <option key={y} value={y}>
                  {y}
                </option>
              );
            })}
          </select>
          <a className="btn-primary text-sm" href={`/api/workflow/equipamentos/program/pdf?year=${year}`} target="_blank" rel="noreferrer">
            Gerar PDF
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div className="border border-gray-200 rounded-md p-3 text-center">
          <p className="text-xs text-gray-500">Total no Programa</p>
          <p className="text-xl font-semibold text-gray-800">{total}</p>
        </div>
        <div className="border border-gray-200 rounded-md p-3 text-center">
          <p className="text-xs text-gray-500">Calibrados no Prazo</p>
          <p className="text-xl font-semibold text-green-700">{total ? Math.round((onTime / total) * 100) : 0}%</p>
        </div>
        <div className="border border-gray-200 rounded-md p-3 text-center">
          <p className="text-xs text-gray-500">A Vencer em 30 dias</p>
          <p className="text-xl font-semibold text-amber-600">{dueSoon}</p>
        </div>
        <div className="border border-gray-200 rounded-md p-3 text-center">
          <p className="text-xs text-gray-500">Vencidos/Não Calibrados</p>
          <p className="text-xl font-semibold text-red-600">{overdue}</p>
        </div>
      </div>

      <div className="overflow-x-auto mb-5">
        <table className="table-base">
          <thead>
            <tr>
              <th>Código</th>
              <th>Equipamento</th>
              <th>Local</th>
              <th>Última Calibração</th>
              <th>Próxima Calibração</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {program.map((p) => {
              const deadline = calibrationDeadlineStatus(p.nextCalibrationAt);
              return (
                <tr key={p.id}>
                  <td className="font-medium text-gray-800">{p.code}</td>
                  <td>{p.name}</td>
                  <td>{EQUIPMENT_LOCATION_LABELS[p.location]}</td>
                  <td>{p.lastCalibrationAt ? formatDate(p.lastCalibrationAt) : "-"}</td>
                  <td>{p.nextCalibrationAt ? formatDate(p.nextCalibrationAt) : "-"}</td>
                  <td>
                    <Badge className={deadline.color}>{deadline.label}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="border-t border-gray-200 pt-4">
        <p className="text-xs font-semibold text-gray-600 mb-2">Análise Crítica do Programa ({year})</p>
        {loadingReview || !review ? (
          <p className="text-xs text-gray-400">Carregando...</p>
        ) : (
          <div className="space-y-3 max-w-xl">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Parecer da Análise Crítica">
              <textarea
                className="input"
                rows={3}
                disabled={!canManage}
                value={review.opinion}
                onChange={(e) => setReview((r) => (r ? { ...r, opinion: e.target.value } : r))}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Responsável pela Análise">
                <select className="input" disabled={!canManage} value={review.reviewerId} onChange={(e) => setReview((r) => (r ? { ...r, reviewerId: e.target.value } : r))}>
                  <option value="">Selecione...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Data da Análise">
                <input
                  type="date"
                  className="input"
                  disabled={!canManage}
                  value={review.reviewedAt}
                  onChange={(e) => setReview((r) => (r ? { ...r, reviewedAt: e.target.value } : r))}
                />
              </Field>
            </div>
            {canManage && (
              <button className="btn-primary" disabled={saving} onClick={handleSaveReview}>
                {saving ? "Salvando..." : "Salvar Análise Crítica"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
