import Link from "next/link";
import clsx from "clsx";

// Abas principais do WorkFlow.
export const WORKFLOW_MAIN_TABS = [
  { value: "sgq", label: "Gestão da Qualidade (SGQ)", enabled: true },
  { value: "equipamentos", label: "Equipamentos", enabled: true },
  { value: "processo-produtivo", label: "Processo Produtivo", enabled: true },
] as const;

export function WorkflowMainTabs({ active }: { active: string }) {
  return (
    <div className="flex gap-1 border-b border-gray-200 mb-4 overflow-x-auto">
      {WORKFLOW_MAIN_TABS.map((tab) => (
        <Link
          key={tab.value}
          href={tab.enabled ? `/workflow?tab=${tab.value}` : "#"}
          aria-disabled={!tab.enabled}
          className={clsx(
            "px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors",
            active === tab.value
              ? "border-brand-600 text-brand-700"
              : "border-transparent text-gray-500 hover:text-gray-700",
            !tab.enabled && "cursor-not-allowed text-gray-300 hover:text-gray-300",
          )}
        >
          {tab.label}
          {!tab.enabled && <span className="ml-1.5 badge bg-gray-100 text-gray-500">em construção</span>}
        </Link>
      ))}
    </div>
  );
}

export const SGQ_SUB_TABS = [
  { value: "lista-mestra", label: "Lista Mestra" },
  { value: "documento-externo", label: "Controle de Documento Externo" },
  { value: "auditorias", label: "Auditorias" },
  { value: "proficiencia", label: "Ensaio de Proficiência" },
  { value: "treinamentos", label: "Treinamentos" },
  { value: "pesquisa-satisfacao", label: "Pesquisa de Satisfação" },
  { value: "reclamacao", label: "Reclamação" },
  { value: "trabalho-nao-conforme", label: "Trabalho Não Conforme" },
  { value: "acao-corretiva", label: "Ação Corretiva" },
  { value: "risco-oportunidades", label: "Risco e Oportunidades" },
  { value: "backups", label: "Controle de Backups" },
] as const;

export function SgqSubTabs({ active }: { active: string }) {
  return (
    <div className="flex gap-1.5 flex-wrap mb-5">
      {SGQ_SUB_TABS.map((tab) => (
        <Link
          key={tab.value}
          href={`/workflow?tab=sgq&sub=${tab.value}`}
          className={clsx(
            "px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors",
            active === tab.value ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

export const EQUIPAMENTOS_SUB_TABS = [
  { value: "registro", label: "Registro de Equipamentos" },
  { value: "calibracao", label: "Calibração e Análise Crítica" },
  { value: "verificacao", label: "Verificação Intermediária" },
  { value: "manutencao", label: "Manutenção" },
  { value: "programa-calibracao", label: "Programa de Calibração" },
] as const;

export function EquipamentosSubTabs({ active }: { active: string }) {
  return (
    <div className="flex gap-1.5 flex-wrap mb-5">
      {EQUIPAMENTOS_SUB_TABS.map((tab) => (
        <Link
          key={tab.value}
          href={`/workflow?tab=equipamentos&sub=${tab.value}`}
          className={clsx(
            "px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors",
            active === tab.value ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

export const PROCESSO_PRODUTIVO_SUB_TABS = [
  { value: "analise-critica", label: "Análise Crítica de Pedidos" },
  { value: "coleta", label: "Coleta e Medição em Campo" },
  { value: "recepcao-amostras", label: "Recepção de Amostras" },
  { value: "ensaios-relatorio", label: "Ensaios, Cálculos e Relatório Final" },
] as const;

export function ProcessoProdutivoSubTabs({ active }: { active: string }) {
  return (
    <div className="flex gap-1.5 flex-wrap mb-5">
      {PROCESSO_PRODUTIVO_SUB_TABS.map((tab) => (
        <Link
          key={tab.value}
          href={`/workflow?tab=processo-produtivo&sub=${tab.value}`}
          className={clsx(
            "px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors",
            active === tab.value ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
