"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { VERIFICATION_RESULT_LABELS, VERIFICATION_RESULT_COLORS, formatDateTime } from "@/lib/format";

export interface VerificationRow {
  id: string;
  code: string;
  performedAt: string | Date;
  standardUsed: string | null;
  nominalValue: number;
  readValue: number;
  difference: number;
  acceptanceCriteria: number;
  unit: string | null;
  result: string;
  equipment: { id: string; code: string; name: string };
  responsible: { name: string } | null;
}

const emptyForm = {
  equipmentId: "",
  performedAt: "",
  standardUsed: "",
  nominalValue: "",
  readValue: "",
  acceptanceCriteria: "",
  unit: "",
  responsibleId: "",
};

export function IntermediateVerificationsPanel({
  verifications,
  equipments,
  employees,
  canRegister,
  canOpenTnc,
}: {
  verifications: VerificationRow[];
  equipments: { id: string; code: string; name: string }[];
  employees: { id: string; name: string }[];
  canRegister: boolean;
  canOpenTnc: boolean;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chartEquipmentId, setChartEquipmentId] = useState(equipments[0]?.id ?? "");
  const [chartYear, setChartYear] = useState(String(new Date().getFullYear()));

  async function handleSubmit() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/workflow/equipamentos/verifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        equipmentId: form.equipmentId,
        performedAt: form.performedAt,
        standardUsed: form.standardUsed || null,
        nominalValue: Number(form.nominalValue),
        readValue: Number(form.readValue),
        acceptanceCriteria: Number(form.acceptanceCriteria),
        unit: form.unit || null,
        responsibleId: form.responsibleId || null,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar a verificação.");
      return;
    }
    setCreating(false);
    setForm(emptyForm);
    router.refresh();
  }

  async function handleOpenTnc(v: VerificationRow) {
    const res = await fetch("/api/workflow/non-conforming-works", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        identifiedAt: new Date().toISOString(),
        sector: "Equipamento Fora de Calibração",
        origin: "Verificação Intermediária",
        affectedReference: v.equipment.code,
        description: `Verificação Intermediária ${v.code} do equipamento ${v.equipment.code} (${v.equipment.name}) resultou Não Conforme — valor lido ${v.readValue}, nominal ${v.nominalValue}, critério ${v.acceptanceCriteria}.`,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      window.alert(data.error ?? "Não foi possível abrir o Trabalho Não Conforme.");
      return;
    }
    window.alert(`Trabalho Não Conforme ${data.work?.code ?? ""} aberto com sucesso.`);
    router.refresh();
  }

  const chartData = useMemo(() => {
    const points = verifications
      .filter((v) => v.equipment.id === chartEquipmentId && new Date(v.performedAt).getFullYear() === Number(chartYear))
      .sort((a, b) => new Date(a.performedAt).getTime() - new Date(b.performedAt).getTime());
    return points;
  }, [verifications, chartEquipmentId, chartYear]);

  const years = useMemo(() => {
    const set = new Set(verifications.filter((v) => v.equipment.id === chartEquipmentId).map((v) => String(new Date(v.performedAt).getFullYear())));
    set.add(String(new Date().getFullYear()));
    return Array.from(set).sort().reverse();
  }, [verifications, chartEquipmentId]);

  const chart = useMemo(() => {
    if (chartData.length === 0) return null;
    const last = chartData[chartData.length - 1];
    const nominal = last.nominalValue;
    const upper = nominal + last.acceptanceCriteria;
    const lower = nominal - last.acceptanceCriteria;
    const values = chartData.map((p) => p.readValue);
    const min = Math.min(lower, ...values);
    const max = Math.max(upper, ...values);
    const span = max - min || 1;
    const width = 680;
    const height = 200;
    const padding = 30;
    const toY = (value: number) => height - padding - ((value - min) / span) * (height - padding * 2);
    const toX = (index: number) => padding + (index * (width - padding * 2)) / Math.max(1, chartData.length - 1);
    const linePoints = chartData.map((p, i) => `${toX(i)},${toY(p.readValue)}`).join(" ");
    return { width, height, padding, nominal, upper, lower, toY, toX, linePoints };
  }, [chartData]);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-sm font-semibold text-gray-800">Verificação Intermediária</h2>
        {canRegister && (
          <button
            className="btn-primary text-sm"
            onClick={() => {
              setForm(emptyForm);
              setCreating(true);
            }}
          >
            Nova Verificação
          </button>
        )}
      </div>

      <div className="mb-5">
        <p className="text-xs font-medium text-gray-600 mb-2">Gráfico Anual de Tendência (Carta de Controle do Equipamento)</p>
        <div className="flex gap-3 mb-2">
          <select className="input max-w-xs" value={chartEquipmentId} onChange={(e) => setChartEquipmentId(e.target.value)}>
            {equipments.map((e) => (
              <option key={e.id} value={e.id}>
                {e.code} — {e.name}
              </option>
            ))}
          </select>
          <select className="input max-w-[7rem]" value={chartYear} onChange={(e) => setChartYear(e.target.value)}>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        {!chart ? (
          <p className="text-xs text-gray-400">Nenhuma verificação registrada para este equipamento neste ano.</p>
        ) : (
          <svg width={chart.width} height={chart.height} className="border border-gray-200 rounded-md bg-white">
            <line x1={chart.padding} y1={chart.toY(chart.nominal)} x2={chart.width - chart.padding} y2={chart.toY(chart.nominal)} stroke="#2563eb" strokeWidth={1.5} />
            <line x1={chart.padding} y1={chart.toY(chart.upper)} x2={chart.width - chart.padding} y2={chart.toY(chart.upper)} stroke="#dc2626" strokeDasharray="4 3" strokeWidth={1} />
            <line x1={chart.padding} y1={chart.toY(chart.lower)} x2={chart.width - chart.padding} y2={chart.toY(chart.lower)} stroke="#dc2626" strokeDasharray="4 3" strokeWidth={1} />
            <polyline points={chart.linePoints} fill="none" stroke="#16a34a" strokeWidth={2} />
            {chartData.map((p, i) => (
              <circle key={p.id} cx={chart.toX(i)} cy={chart.toY(p.readValue)} r={3} fill={p.result === "CONFORME" ? "#16a34a" : "#dc2626"} />
            ))}
            <text x={chart.padding} y={12} fontSize={10} fill="#2563eb">
              Nominal: {chart.nominal}
            </text>
            <text x={chart.padding} y={chart.height - 4} fontSize={10} fill="#dc2626">
              Limites: {chart.lower.toFixed(2)} a {chart.upper.toFixed(2)}
            </text>
          </svg>
        )}
      </div>

      <div className="mb-3">
        <SearchInput placeholder="Buscar por código ou equipamento..." />
      </div>

      {verifications.length === 0 ? (
        <EmptyState title="Nenhuma verificação registrada" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Equipamento</th>
                <th>Data/Hora</th>
                <th>Nominal</th>
                <th>Lido</th>
                <th>Erro</th>
                <th>Resultado</th>
                <th>Responsável</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {verifications.map((v) => (
                <tr key={v.id}>
                  <td className="font-medium text-gray-800">{v.code}</td>
                  <td>{v.equipment.code}</td>
                  <td>{formatDateTime(v.performedAt)}</td>
                  <td>
                    {v.nominalValue} {v.unit ?? ""}
                  </td>
                  <td>
                    {v.readValue} {v.unit ?? ""}
                  </td>
                  <td>{v.difference > 0 ? `+${v.difference.toFixed(3)}` : v.difference.toFixed(3)}</td>
                  <td>
                    <Badge className={VERIFICATION_RESULT_COLORS[v.result]}>{VERIFICATION_RESULT_LABELS[v.result]}</Badge>
                  </td>
                  <td>{v.responsible?.name ?? "-"}</td>
                  <td className="whitespace-nowrap">
                    {canOpenTnc && v.result === "NAO_CONFORME" && (
                      <button className="text-red-600 hover:underline text-xs" onClick={() => handleOpenTnc(v)}>
                        + Abrir TNC
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <Modal title="Nova Verificação Intermediária" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Equipamento" required>
              <select className="input" value={form.equipmentId} onChange={(e) => setForm((f) => ({ ...f, equipmentId: e.target.value }))}>
                <option value="">Selecione...</option>
                {equipments.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.code} — {e.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Data/Hora" required>
              <input type="datetime-local" className="input" value={form.performedAt} onChange={(e) => setForm((f) => ({ ...f, performedAt: e.target.value }))} />
            </Field>
            <Field label="Padrão/MRC Utilizado">
              <input className="input" value={form.standardUsed} onChange={(e) => setForm((f) => ({ ...f, standardUsed: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Valor Nominal" required>
                <input type="number" step="any" className="input" value={form.nominalValue} onChange={(e) => setForm((f) => ({ ...f, nominalValue: e.target.value }))} />
              </Field>
              <Field label="Valor Lido" required>
                <input type="number" step="any" className="input" value={form.readValue} onChange={(e) => setForm((f) => ({ ...f, readValue: e.target.value }))} />
              </Field>
              <Field label="Unidade">
                <input className="input" value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} placeholder="°C, g..." />
              </Field>
            </div>
            <Field label="Critério de Aceitação (± magnitude)" required>
              <input type="number" step="any" className="input" value={form.acceptanceCriteria} onChange={(e) => setForm((f) => ({ ...f, acceptanceCriteria: e.target.value }))} />
            </Field>
            <Field label="Responsável">
              <select className="input" value={form.responsibleId} onChange={(e) => setForm((f) => ({ ...f, responsibleId: e.target.value }))}>
                <option value="">Selecione...</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleSubmit}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
