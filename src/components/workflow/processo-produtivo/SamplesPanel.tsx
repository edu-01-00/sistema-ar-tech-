"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { SAMPLE_DESTINATION_LABELS, SAMPLE_INTEGRITY_LABELS, SAMPLE_INTEGRITY_COLORS, SAMPLE_DISPOSAL_LABELS } from "@/lib/format";

export interface SampleRow {
  id: string;
  code: string;
  parameterLabel: string;
  mediaLabel: string | null;
  replicateLabel: string;
  destination: string;
  receivedAt: string | Date | null;
  integrity: string | null;
  disposal: string | null;
  fieldCollection: { code: string; pointLabel: string; serviceOrder: { code: string; proposal: { client: { corporateName: string } } } };
}

export function SamplesPanel({ samples, canEdit }: { samples: SampleRow[]; canEdit: boolean }) {
  const router = useRouter();
  const [receivingId, setReceivingId] = useState<string | null>(null);
  const [receivedAt, setReceivedAt] = useState("");
  const [integrity, setIntegrity] = useState("INTEGRA");
  const [integrityNotes, setIntegrityNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openReceive(id: string) {
    setReceivingId(id);
    setReceivedAt(new Date().toISOString().slice(0, 16));
    setIntegrity("INTEGRA");
    setIntegrityNotes("");
    setError(null);
  }

  async function handleReceive() {
    if (!receivingId) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/processo-produtivo/samples/${receivingId}/receive`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receivedAt, integrity, integrityNotes: integrityNotes || null }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Não foi possível registrar o recebimento.");
      return;
    }
    setReceivingId(null);
    router.refresh();
  }

  async function handleDisposal(id: string, disposal: string) {
    const res = await fetch(`/api/workflow/processo-produtivo/samples/${id}/disposal`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ disposal }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      window.alert(data.error ?? "Não foi possível registrar o destino da amostra.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="card p-5">
      <h2 className="text-sm font-semibold text-gray-800 mb-4">Recepção de Amostras</h2>
      <div className="mb-3">
        <SearchInput placeholder="Buscar por código, parâmetro ou ficha de coleta..." />
      </div>

      {samples.length === 0 ? (
        <EmptyState title="Nenhuma amostra" description="Amostras são geradas automaticamente ao concluir uma Ficha de Campo, para parâmetros marcados como Local = Laboratório." />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nº OS</th>
                <th>Cliente</th>
                <th>Ponto</th>
                <th>Parâmetro</th>
                <th>Réplica</th>
                <th>Destino</th>
                <th>Integridade</th>
                <th>Destino Final</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {samples.map((s) => (
                <tr key={s.id}>
                  <td className="font-medium text-gray-800">{s.code}</td>
                  <td>{s.fieldCollection.serviceOrder.code}</td>
                  <td>{s.fieldCollection.serviceOrder.proposal.client.corporateName}</td>
                  <td>{s.fieldCollection.pointLabel}</td>
                  <td>
                    {s.parameterLabel} {s.mediaLabel ? `(${s.mediaLabel})` : ""}
                  </td>
                  <td>{s.replicateLabel}</td>
                  <td>{SAMPLE_DESTINATION_LABELS[s.destination]}</td>
                  <td>{s.integrity ? <Badge className={SAMPLE_INTEGRITY_COLORS[s.integrity]}>{SAMPLE_INTEGRITY_LABELS[s.integrity]}</Badge> : <span className="text-xs text-amber-600">Pendente</span>}</td>
                  <td>{s.disposal ? SAMPLE_DISPOSAL_LABELS[s.disposal] : "-"}</td>
                  <td className="whitespace-nowrap space-x-2">
                    {canEdit && !s.receivedAt && (
                      <button className="text-brand-600 hover:underline text-xs" onClick={() => openReceive(s.id)}>
                        Receber
                      </button>
                    )}
                    {canEdit && s.receivedAt && !s.disposal && (
                      <select className="input !w-32 !py-1 text-xs" defaultValue="" onChange={(e) => e.target.value && handleDisposal(s.id, e.target.value)}>
                        <option value="">Destino final...</option>
                        {Object.entries(SAMPLE_DISPOSAL_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {receivingId && (
        <Modal title="Recepção de Amostra" onClose={() => setReceivingId(null)}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Data/Hora do Recebimento" required>
              <input type="datetime-local" className="input" value={receivedAt} onChange={(e) => setReceivedAt(e.target.value)} />
            </Field>
            <Field label="Integridade" required>
              <select className="input" value={integrity} onChange={(e) => setIntegrity(e.target.value)}>
                {Object.entries(SAMPLE_INTEGRITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Observações">
              <textarea className="input" rows={2} value={integrityNotes} onChange={(e) => setIntegrityNotes(e.target.value)} placeholder="Consultar ao cliente em caso de dano ou ruptura de lacre." />
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleReceive}>
              {saving ? "Salvando..." : "Confirmar Recebimento"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
