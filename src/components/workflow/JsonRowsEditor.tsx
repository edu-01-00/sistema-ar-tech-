"use client";

// Editor genérico de listas dinâmicas (adicionar/remover linhas), usado para
// campos repetíveis armazenados como JSON (cronograma de auditoria, 5W2H de
// ação corretiva, plano de ação de risco/oportunidade, etc.) — evita criar
// uma tabela de banco dedicada para cada lista simples deste tipo.
export interface JsonRowColumn {
  key: string;
  label: string;
  type?: "text" | "date" | "checkbox" | "select" | "textarea";
  options?: { value: string; label: string }[];
  rows?: number; // nº de linhas, usado apenas com type "textarea" (padrão 2, igual ao campo Objetivo)
}

export function JsonRowsEditor({
  columns,
  rows,
  onChange,
}: {
  columns: JsonRowColumn[];
  rows: Record<string, string | boolean>[];
  onChange: (rows: Record<string, string | boolean>[]) => void;
}) {
  function updateRow(index: number, key: string, value: string | boolean) {
    const next = rows.map((r, i) => (i === index ? { ...r, [key]: value } : r));
    onChange(next);
  }

  function addRow() {
    onChange([...rows, Object.fromEntries(columns.map((c) => [c.key, c.type === "checkbox" ? false : ""]))]);
  }

  function removeRow(index: number) {
    onChange(rows.filter((_, i) => i !== index));
  }

  return (
    <div className="border border-gray-200 rounded-md overflow-hidden">
      <table className="table-base text-xs">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key}>{c.label}</th>
            ))}
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length + 1} className="text-center text-gray-400 py-3">
                Nenhum item adicionado.
              </td>
            </tr>
          )}
          {rows.map((row, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c.key}>
                  {c.type === "checkbox" ? (
                    <input
                      type="checkbox"
                      checked={Boolean(row[c.key])}
                      onChange={(e) => updateRow(i, c.key, e.target.checked)}
                    />
                  ) : c.type === "select" ? (
                    <select
                      className="input text-xs"
                      value={String(row[c.key] ?? "")}
                      onChange={(e) => updateRow(i, c.key, e.target.value)}
                    >
                      <option value="">-</option>
                      {c.options?.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : c.type === "textarea" ? (
                    <textarea
                      className="input text-xs"
                      rows={c.rows ?? 2}
                      value={String(row[c.key] ?? "")}
                      onChange={(e) => updateRow(i, c.key, e.target.value)}
                    />
                  ) : (
                    <input
                      type={c.type === "date" ? "date" : "text"}
                      className="input text-xs"
                      value={String(row[c.key] ?? "")}
                      onChange={(e) => updateRow(i, c.key, e.target.value)}
                    />
                  )}
                </td>
              ))}
              <td>
                <button type="button" className="text-red-600 hover:underline" onClick={() => removeRow(i)}>
                  Remover
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" onClick={addRow} className="btn-secondary text-xs m-2">
        + Adicionar item
      </button>
    </div>
  );
}
