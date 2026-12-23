"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { SectionUpdatedBadge } from "@/components/workflow/SectionUpdatedBadge";
import {
  formatDate,
  formatDateTime,
  DOCUMENT_MATRIX_LABELS,
  QUALITY_DOCUMENT_TYPE_LABELS,
  QUALITY_DOCUMENT_STATUS_LABELS,
  QUALITY_DOCUMENT_STATUS_COLORS,
} from "@/lib/format";

export interface QualityDocumentRevisionRow {
  id: string;
  revision: number;
  fileName: string | null;
  createdAt: string | Date;
}

export interface QualityDocumentRow {
  id: string;
  code: string;
  name: string;
  type: string;
  matrix: string | null;
  revision: number;
  status: string;
  content: string | null;
  externalLink: string | null;
  fileName: string | null;
  vigenciaAt: string | Date | null;
  nextRevisionAt: string | Date | null;
  controlledCopies: unknown;
  createdBy?: { name: string } | null;
  updatedBy?: { name: string } | null;
  updatedAt: string | Date;
  revisions?: QualityDocumentRevisionRow[];
}

type ControlledCopy = { holder: string; location?: string; deliveredAt?: string };

const emptyForm = {
  code: "",
  name: "",
  type: "PROCEDIMENTO",
  matrix: "",
  content: "",
  externalLink: "",
  vigenciaAt: "",
  nextRevisionAt: "",
  hasControlledCopies: false,
  controlledCopies: [] as ControlledCopy[],
  generateRevision: true,
};

export function QualityDocumentsPanel({ documents, canManage, lastUpdatedAt, lastUpdatedByName }: { documents: QualityDocumentRow[]; canManage: boolean; lastUpdatedAt: string | Date | null; lastUpdatedByName: string | null }) {
  const router = useRouter();
  const [editing, setEditing] = useState<QualityDocumentRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<QualityDocumentRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function openCreate() {
    setForm(emptyForm);
    setCreating(true);
  }

  function openEdit(doc: QualityDocumentRow) {
    const copies = Array.isArray(doc.controlledCopies) ? (doc.controlledCopies as ControlledCopy[]) : [];
    setForm({
      code: doc.code,
      name: doc.name,
      type: doc.type,
      matrix: doc.matrix ?? "",
      content: doc.content ?? "",
      externalLink: doc.externalLink ?? "",
      vigenciaAt: doc.vigenciaAt ? String(doc.vigenciaAt).slice(0, 10) : "",
      nextRevisionAt: doc.nextRevisionAt ? String(doc.nextRevisionAt).slice(0, 10) : "",
      hasControlledCopies: copies.length > 0,
      controlledCopies: copies,
      generateRevision: true,
    });
    setEditing(doc);
  }

  async function openView(doc: QualityDocumentRow) {
    setViewing(doc);
    const res = await fetch(`/api/workflow/quality-documents/${doc.id}`);
    if (res.ok) {
      const data = await res.json();
      setViewing(data.document);
    }
  }

  function updateCopy(index: number, patch: Partial<ControlledCopy>) {
    setForm((f) => ({ ...f, controlledCopies: f.controlledCopies.map((c, i) => (i === index ? { ...c, ...patch } : c)) }));
  }

  async function handleSubmit() {
    setSaving(true);
    setError(null);
    const fd = new FormData();
    fd.append(
      "data",
      JSON.stringify({
        code: form.code,
        name: form.name,
        type: form.type,
        matrix: form.matrix || null,
        content: form.content || null,
        externalLink: form.externalLink || null,
        vigenciaAt: form.vigenciaAt || null,
        nextRevisionAt: form.nextRevisionAt || null,
        controlledCopies: form.hasControlledCopies ? form.controlledCopies : [],
        generateRevision: form.generateRevision,
      }),
    );
    if (fileRef.current?.files?.[0]) fd.append("file", fileRef.current.files[0]);

    const url = editing ? `/api/workflow/quality-documents/${editing.id}` : "/api/workflow/quality-documents";
    const res = await fetch(url, { method: editing ? "PUT" : "POST", body: fd });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar o documento.");
      return;
    }
    setCreating(false);
    setEditing(null);
    router.refresh();
  }

  async function handleToggleObsolete(doc: QualityDocumentRow) {
    const action = doc.status === "VIGENTE" ? "obsoletar" : "reativar";
    if (!window.confirm(`Deseja ${action} o documento "${doc.name}"?`)) return;
    const res = await fetch(`/api/workflow/quality-documents/${doc.id}/obsolete`, { method: "PATCH" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error ?? "Não foi possível concluir a operação.");
      return;
    }
    router.refresh();
  }

  const open = creating || Boolean(editing);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Lista Mestra de Documentos</h2>
          <p className="text-xs text-gray-500 mt-0.5">Manuais, procedimentos, instruções de trabalho e formulários do SGQ.</p>
          <SectionUpdatedBadge updatedAt={lastUpdatedAt} updatedByName={lastUpdatedByName} />
        </div>
        {canManage && (
          <button className="btn-primary text-sm" onClick={openCreate}>
            Novo documento
          </button>
        )}
      </div>

      <div className="mb-4">
        <SearchInput placeholder="Buscar por código ou nome..." />
      </div>

      {documents.length === 0 ? (
        <EmptyState title="Nenhum documento cadastrado" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nome</th>
                <th>Tipo</th>
                <th>Matriz</th>
                <th>Rev.</th>
                <th>Status</th>
                <th>Próxima revisão</th>
                <th>Última alteração</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {documents.map((d) => (
                <tr key={d.id}>
                  <td className="font-medium text-gray-800 whitespace-nowrap">{d.code}</td>
                  <td>{d.name}</td>
                  <td>{QUALITY_DOCUMENT_TYPE_LABELS[d.type] ?? d.type}</td>
                  <td>{d.matrix ? DOCUMENT_MATRIX_LABELS[d.matrix] : "-"}</td>
                  <td>{d.revision}</td>
                  <td>
                    <Badge className={QUALITY_DOCUMENT_STATUS_COLORS[d.status]}>{QUALITY_DOCUMENT_STATUS_LABELS[d.status] ?? d.status}</Badge>
                  </td>
                  <td>{d.nextRevisionAt ? formatDate(d.nextRevisionAt) : "-"}</td>
                  <td className="text-xs text-gray-500">
                    {formatDateTime(d.updatedAt)}
                    {d.updatedBy?.name ? ` · ${d.updatedBy.name}` : ""}
                  </td>
                  <td className="whitespace-nowrap">
                    <button className="text-brand-600 hover:underline text-xs mr-2" onClick={() => openView(d)}>
                      Ver
                    </button>
                    {canManage && (
                      <>
                        <button className="text-brand-600 hover:underline text-xs mr-2" onClick={() => openEdit(d)}>
                          Editar
                        </button>
                        <button className="text-red-600 hover:underline text-xs" onClick={() => handleToggleObsolete(d)}>
                          {d.status === "VIGENTE" ? "Obsoletar" : "Reativar"}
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

      {viewing && (
        <Modal title={`${viewing.code} — ${viewing.name}`} onClose={() => setViewing(null)}>
          <div className="space-y-3 text-sm">
            {viewing.content && <div className="prose-sm border border-gray-200 rounded-md p-3" dangerouslySetInnerHTML={{ __html: viewing.content }} />}
            {viewing.externalLink && (
              <p>
                Link externo:{" "}
                <a href={viewing.externalLink} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
                  {viewing.externalLink}
                </a>
              </p>
            )}
            {viewing.fileName && (
              <p>
                Arquivo vigente:{" "}
                <a href={`/api/workflow/quality-documents/${viewing.id}/download`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
                  {viewing.fileName}
                </a>
              </p>
            )}
            {Array.isArray(viewing.controlledCopies) && (viewing.controlledCopies as ControlledCopy[]).length > 0 && (
              <div>
                <p className="font-medium text-gray-700 text-xs mb-1">Cópias controladas</p>
                <ul className="text-xs text-gray-600 list-disc list-inside">
                  {(viewing.controlledCopies as ControlledCopy[]).map((c, i) => (
                    <li key={i}>
                      {c.holder} {c.location ? `— ${c.location}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {viewing.revisions && viewing.revisions.length > 0 && (
              <div className="border-t border-gray-200 pt-3">
                <p className="font-medium text-gray-700 text-xs mb-1">Revisões obsoletas</p>
                <ul className="text-xs space-y-1">
                  {viewing.revisions.map((r) => (
                    <li key={r.id} className="flex items-center justify-between">
                      <span>
                        Revisão {r.revision} — {formatDateTime(r.createdAt)}
                      </span>
                      {r.fileName && (
                        <a href={`/api/workflow/quality-documents/${viewing.id}/revisions/${r.id}/download`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
                          Ver PDF
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Modal>
      )}

      {open && (
        <Modal title={editing ? "Editar documento" : "Novo documento"} onClose={() => (setCreating(false), setEditing(null))}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Código" required>
                <input className="input" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} />
              </Field>
              <Field label="Nome" required>
                <input className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tipo" required>
                <select className="input" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
                  {Object.entries(QUALITY_DOCUMENT_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Matriz">
                <select className="input" value={form.matrix} onChange={(e) => setForm((f) => ({ ...f, matrix: e.target.value }))}>
                  <option value="">-</option>
                  {Object.entries(DOCUMENT_MATRIX_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Conteúdo (rich text)">
              <textarea className="input" rows={5} value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} placeholder="Pode usar HTML simples (negrito, listas, etc.)" />
            </Field>
            <Field label="Link externo (OneDrive/SharePoint)">
              <input className="input" value={form.externalLink} onChange={(e) => setForm((f) => ({ ...f, externalLink: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Vigência desde">
                <input type="date" className="input" value={form.vigenciaAt} onChange={(e) => setForm((f) => ({ ...f, vigenciaAt: e.target.value }))} />
              </Field>
              <Field label="Próxima revisão">
                <input type="date" className="input" value={form.nextRevisionAt} onChange={(e) => setForm((f) => ({ ...f, nextRevisionAt: e.target.value }))} />
              </Field>
            </div>
            <Field label="Arquivo PDF (opcional)">
              <input ref={fileRef} type="file" accept="application/pdf" className="input" />
            </Field>

            <Field label="Possui cópia controlada?">
              <select
                className="input"
                value={form.hasControlledCopies ? "SIM" : "NAO"}
                onChange={(e) => setForm((f) => ({ ...f, hasControlledCopies: e.target.value === "SIM" }))}
              >
                <option value="NAO">Não</option>
                <option value="SIM">Sim</option>
              </select>
            </Field>
            {form.hasControlledCopies && (
              <div className="border border-gray-200 rounded-md p-3 space-y-2">
                {form.controlledCopies.map((c, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                    <input className="input text-xs" placeholder="Local/posse" value={c.holder} onChange={(e) => updateCopy(i, { holder: e.target.value })} />
                    <input className="input text-xs" placeholder="Observação" value={c.location ?? ""} onChange={(e) => updateCopy(i, { location: e.target.value })} />
                    <button type="button" className="text-red-600 hover:underline text-xs" onClick={() => setForm((f) => ({ ...f, controlledCopies: f.controlledCopies.filter((_, idx) => idx !== i) }))}>
                      Remover
                    </button>
                  </div>
                ))}
                <button type="button" className="btn-secondary text-xs" onClick={() => setForm((f) => ({ ...f, controlledCopies: [...f.controlledCopies, { holder: "", location: "" }] }))}>
                  + Adicionar cópia
                </button>
              </div>
            )}

            {editing && (
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={form.generateRevision} onChange={(e) => setForm((f) => ({ ...f, generateRevision: e.target.checked }))} />
                Gerar nova revisão (a versão atual será preservada como obsoleta)
              </label>
            )}

            <button className="btn-primary w-full" disabled={saving} onClick={handleSubmit}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
