export function formatCurrency(value: number | string): string {
  const num = typeof value === "string" ? Number(value) : value;
  return num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleDateString("pt-BR");
}

export function formatDateTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleString("pt-BR");
}

export const MATRIX_LABELS: Record<string, string> = {
  EMISSOES_ATMOSFERICAS: "Emissões Atmosféricas",
  QUALIDADE_AR: "Qualidade do Ar",
  RUIDO_AMBIENTAL: "Ruído Ambiental",
};

export const DOCUMENT_MATRIX_LABELS: Record<string, string> = {
  ...MATRIX_LABELS,
  SGQ: "SGQ",
};

// Formata número substituindo ponto por vírgula (padrão brasileiro), sem alterar o valor.
export function formatDecimalComma(value: number | string | null | undefined): string {
  if (value == null || value === "") return "-";
  return String(value).replace(".", ",");
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  A_VISTA: "À vista",
  PARCELADO: "Parcelado",
  BOLETO: "Boleto",
  DEPOSITO_PIX: "Depósito / PIX",
};

export const PAYMENT_TERM_LABELS: Record<string, string> = {
  DIAS_15: "15 dias",
  DIAS_30: "30 dias",
  DIAS_15_30: "15/30 dias (dividido)",
  DIAS_30_60_90: "30/60/90 dias",
};

export const PROPOSAL_STATUS_LABELS: Record<string, string> = {
  EM_ELABORACAO: "Em elaboração",
  ENVIADA: "Enviada",
  APROVADA: "Aprovada",
  NAO_APROVADA: "Não aprovada",
  CANCELADA: "Cancelada",
};

export const PROPOSAL_STATUS_COLORS: Record<string, string> = {
  EM_ELABORACAO: "bg-gray-100 text-gray-700",
  ENVIADA: "bg-blue-100 text-blue-700",
  APROVADA: "bg-green-100 text-green-700",
  NAO_APROVADA: "bg-red-100 text-red-700",
  CANCELADA: "bg-red-100 text-red-800",
};

export const EMPLOYEE_DOCUMENT_CATEGORY_LABELS: Record<string, string> = {
  CONTRATACAO: "Contratação",
  SEGURANCA_TRABALHO: "Segurança do Trabalho",
  CURSO: "Curso",
  EXAME: "Exame",
  OUTRO: "Outro",
};

export const CHIMNEY_INSTALLATION_YEAR_LABELS: Record<string, string> = {
  ANTERIOR_2007: "Anterior a 02/01/2007",
  POSTERIOR_2007: "Posterior a 02/01/2007",
};

export const CHIMNEY_ACCESS_TYPE_LABELS: Record<string, string> = {
  PLATAFORMA_FIXA: "Plataforma Fixa",
  PLATAFORMA_ELEVATORIA: "Plataforma elevatória",
  SOLO: "Solo",
  CAMINHAO_MUNCK: "Caminhão Munck",
  TELHADO: "Telhado",
};

export const CHIMNEY_COVERAGE_LABELS: Record<string, string> = {
  COBERTO: "Coberto",
  DESCOBERTO: "Descoberto",
};

export const CHIMNEY_GEOMETRY_LABELS: Record<string, string> = {
  RETANGULAR: "Retangular",
  CIRCULAR: "Circular",
  QUADRADA: "Quadrada",
};

export const ATMOSPHERIC_EMISSION_TYPE_LABELS: Record<string, string> = {
  COMBUSTAO: "Combustão",
  PROCESSO: "Processo",
  NAO_APLICADO: "Não aplicado",
};

export const ATMOSPHERIC_COMBUSTION_TYPE_LABELS: Record<string, string> = {
  EXTERNA: "Externa",
  NAO_EXTERNA: "Não externa",
  NAO_APLICADO: "Não aplicado",
};

export const OPERATIONAL_CYCLE_LABELS: Record<string, string> = {
  CONTINUO: "Contínuo",
  NAO_CONTINUO: "Não Contínuo",
};

export const FUEL_CONSUMPTION_UNIT_LABELS: Record<string, string> = {
  L_H: "L/h",
  M3_H: "m³/h",
  KG_H: "Kg/h",
};

export const PROPOSAL_TEXT_CATEGORY_LABELS: Record<string, string> = {
  FORMA_PAGAMENTO_30: "Forma de Pagamento — condição 30 dias",
  FORMA_PAGAMENTO_15_30: "Forma de Pagamento — condição 15/30 dias",
  DECLARACAO_CONFORMIDADE: "Declaração da Conformidade e Regra de Decisão",
  VALIDADE_PROPOSTA: "Validade da Proposta",
  PRAZO_ENTREGA_RELATORIO: "Prazo de Entrega do Relatório",
  OBSERVACAO_IMPORTANTE: "Observações Importantes",
  PROTECAO_PROPRIEDADE_CLIENTE: "Proteção da Propriedade do Cliente",
  CONFIRMACAO_PROPOSTA: "Confirmação da Proposta / Dúvidas",
  OUTRAS_INFORMACOES: "Outras Informações",
};

// =========================================================================
// WORKFLOW — GESTÃO DA QUALIDADE (SGQ)
// =========================================================================

export const QUALITY_DOCUMENT_TYPE_LABELS: Record<string, string> = {
  MANUAL: "Manual",
  PROCEDIMENTO: "Procedimento",
  INSTRUCAO_TRABALHO: "Instrução de Trabalho",
  FORMULARIO: "Formulário",
  POLITICA: "Política",
  OUTRO: "Outro",
};

export const QUALITY_DOCUMENT_STATUS_LABELS: Record<string, string> = {
  VIGENTE: "Vigente",
  OBSOLETO: "Obsoleto",
};

export const QUALITY_DOCUMENT_STATUS_COLORS: Record<string, string> = {
  VIGENTE: "bg-green-100 text-green-700",
  OBSOLETO: "bg-gray-200 text-gray-600",
};

export const AUDIT_AREA_LABELS: Record<string, string> = {
  COLETA: "Coleta",
  LABORATORIO: "Laboratório",
};

export const AUDIT_TYPE_LABELS: Record<string, string> = {
  INTERNA: "Interna",
  EXTERNA: "Externa",
};

export const AUDIT_PROGRAM_STATUS_LABELS: Record<string, string> = {
  PLANEJADA: "Planejada",
  REALIZADA: "Realizada",
};

export const AUDIT_PROGRAM_STATUS_COLORS: Record<string, string> = {
  PLANEJADA: "bg-amber-100 text-amber-700",
  REALIZADA: "bg-green-100 text-green-700",
};

export const AUDIT_FINDING_RESULT_LABELS: Record<string, string> = {
  CONFORME: "Conforme",
  NAO_CONFORME: "Não conforme",
};

export const PROFICIENCY_EVALUATION_LABELS: Record<string, string> = {
  SATISFATORIO: "Satisfatório",
  INSATISFATORIO: "Insatisfatório",
};

export const PROFICIENCY_EVALUATION_COLORS: Record<string, string> = {
  SATISFATORIO: "bg-green-100 text-green-700",
  INSATISFATORIO: "bg-red-100 text-red-700",
};

export const PROFICIENCY_SCHEDULE_STATUS_LABELS: Record<string, string> = {
  PLANEJADA: "Planejada",
  EM_EXECUCAO: "Em execução",
  REALIZADO: "Realizado",
};

export const PROFICIENCY_SCHEDULE_STATUS_COLORS: Record<string, string> = {
  PLANEJADA: "bg-gray-100 text-gray-700",
  EM_EXECUCAO: "bg-amber-100 text-amber-700",
  REALIZADO: "bg-green-100 text-green-700",
};

export const PERSONNEL_AUTHORIZATION_STATUS_LABELS: Record<string, string> = {
  AUTORIZADO: "Autorizado",
  EM_SUPERVISAO: "Em supervisão",
};

export const PERSONNEL_AUTHORIZATION_STATUS_COLORS: Record<string, string> = {
  AUTORIZADO: "bg-green-100 text-green-700",
  EM_SUPERVISAO: "bg-amber-100 text-amber-700",
};

export const SATISFACTION_SURVEY_STATUS_LABELS: Record<string, string> = {
  PENDENTE_ENVIO: "Pendente de envio",
  AGUARDANDO_RESPOSTA: "Aguardando resposta",
  RESPONDIDA: "Respondida",
};

export const SATISFACTION_SURVEY_STATUS_COLORS: Record<string, string> = {
  PENDENTE_ENVIO: "bg-gray-100 text-gray-700",
  AGUARDANDO_RESPOSTA: "bg-amber-100 text-amber-700",
  RESPONDIDA: "bg-green-100 text-green-700",
};

export const COMPLAINT_STATUS_LABELS: Record<string, string> = {
  ABERTA: "Aberta",
  EM_INVESTIGACAO: "Em investigação",
  AGUARDANDO_RESPOSTA: "Aguardando resposta",
  ENCERRADA: "Encerrada",
};

export const COMPLAINT_STATUS_COLORS: Record<string, string> = {
  ABERTA: "bg-red-100 text-red-700",
  EM_INVESTIGACAO: "bg-amber-100 text-amber-700",
  AGUARDANDO_RESPOSTA: "bg-blue-100 text-blue-700",
  ENCERRADA: "bg-gray-200 text-gray-600",
};

export const COMPLAINT_EVALUATION_LABELS: Record<string, string> = {
  PROCEDENTE: "Procedente",
  IMPROCEDENTE: "Improcedente",
};

export const SATISFACTION_SCALE_LABELS: Record<string, string> = {
  SATISFEITO: "Satisfeito",
  MUITO_SATISFEITO: "Muito Satisfeito",
  REGULAR: "Regular",
  INSATISFEITO: "Insatisfeito",
  MUITO_INSATISFEITO: "Muito Insatisfeito",
};

export const REFERRAL_SOURCE_LABELS: Record<string, string> = {
  SITE: "Site",
  REDE_SOCIAL: "Rede social",
  INDICACAO_TERCEIROS: "Indicação de terceiros",
  OUTRO: "Outro",
};

export const CORRECTIVE_ACTION_PLAN_STATUS_LABELS: Record<string, string> = {
  INICIADA: "Iniciada",
  ANDAMENTO: "Andamento",
  FINALIZADA: "Finalizada",
};

export const NON_CONFORMING_WORK_STATUS_LABELS: Record<string, string> = {
  ABERTO: "Aberto",
  EM_AVALIACAO: "Em avaliação",
  AGUARDANDO_ACAO_CORRETIVA: "Aguardando ação corretiva",
  ENCERRADO: "Encerrado",
};

export const NON_CONFORMING_WORK_STATUS_COLORS: Record<string, string> = {
  ABERTO: "bg-red-100 text-red-700",
  EM_AVALIACAO: "bg-amber-100 text-amber-700",
  AGUARDANDO_ACAO_CORRETIVA: "bg-blue-100 text-blue-700",
  ENCERRADO: "bg-gray-200 text-gray-600",
};

export const NON_CONFORMITY_RECURRENCE_LABELS: Record<string, string> = {
  CORRECAO_PONTUAL: "Apenas correção pontual",
  REQUER_ACAO_CORRETIVA: "Requer ação corretiva",
};

export const CORRECTIVE_ACTION_STATUS_LABELS: Record<string, string> = {
  ABERTA: "Aberta",
  EM_ANALISE: "Em análise",
  EM_EXECUCAO: "Em execução",
  AGUARDANDO_VERIFICACAO_EFICACIA: "Aguardando verificação de eficácia",
  ENCERRADA: "Encerrada",
  ATRASADA: "Atrasada",
};

export const CORRECTIVE_ACTION_STATUS_COLORS: Record<string, string> = {
  ABERTA: "bg-red-100 text-red-700",
  EM_ANALISE: "bg-amber-100 text-amber-700",
  EM_EXECUCAO: "bg-blue-100 text-blue-700",
  AGUARDANDO_VERIFICACAO_EFICACIA: "bg-purple-100 text-purple-700",
  ENCERRADA: "bg-gray-200 text-gray-600",
  ATRASADA: "bg-red-100 text-red-800",
};

export const CORRECTIVE_ACTION_ORIGIN_LABELS: Record<string, string> = {
  AUDITORIA: "Auditoria",
  AVALIACAO_EXTERNA_CGCRE: "Avaliação Externa (CGCRE)",
  TNC: "Trabalho Não Conforme",
  RECLAMACAO: "Reclamação",
  ENSAIO_PROFICIENCIA: "Ensaio de Proficiência",
  GERENCIA: "Gerência",
  OUTROS: "Outros",
};

export const CORRECTIVE_ACTION_EFFECTIVENESS_LABELS: Record<string, string> = {
  EFICAZ: "Eficaz",
  NAO_EFICAZ: "Não eficaz",
};

// Risco e Oportunidades (FOR-003) - Matriz GUT (riscos) / pontuação VT+VF+I (oportunidades)
export const RISK_ACTION_STATUS_LABELS: Record<string, string> = {
  NAO_INICIADO: "Não Iniciado",
  EM_ANDAMENTO: "Em Andamento",
  CONCLUIDO: "Concluído",
  CONTINUO: "Contínuo",
};

export const RISK_LEVEL_LABELS: Record<string, string> = {
  BAIXO: "Baixo",
  MEDIO: "Médio",
  CRITICO: "Crítico",
};

export const RISK_LEVEL_COLORS: Record<string, string> = {
  BAIXO: "bg-green-100 text-green-700",
  MEDIO: "bg-yellow-100 text-yellow-700",
  CRITICO: "bg-red-100 text-red-700",
};

export const RISK_EFFECTIVENESS_RESULT_LABELS: Record<string, string> = {
  EFICAZ_MITIGADO: "Eficaz (Risco Mitigado)",
  PARCIALMENTE_EFICAZ: "Parcialmente Eficaz",
  INEFICAZ_RECORRENTE: "Ineficaz (Risco Recorrente)",
  MONITORAMENTO_CONTINUO: "Monitoramento Contínuo",
  AINDA_NAO_AVALIADO: "Ainda Não Avaliado",
};

export const OPPORTUNITY_STATUS_LABELS: Record<string, string> = {
  NAO_INICIADO: "Não Iniciado",
  EM_ANDAMENTO: "Em Andamento",
  CONCLUIDO: "Concluído",
};

export const OPPORTUNITY_PRIORITY_LABELS: Record<string, string> = {
  ALTA: "Alta",
  MEDIA: "Média",
  BAIXA: "Baixa",
};

export const OPPORTUNITY_PRIORITY_COLORS: Record<string, string> = {
  ALTA: "bg-green-100 text-green-700",
  MEDIA: "bg-yellow-100 text-yellow-700",
  BAIXA: "bg-gray-100 text-gray-700",
};

// Matriz GUT: Pontuação Total = Gravidade x Urgência x Tendência (1-125).
export function gutRiskLevel(gutTotal: number): "BAIXO" | "MEDIO" | "CRITICO" {
  if (gutTotal >= 50) return "CRITICO";
  if (gutTotal >= 20) return "MEDIO";
  return "BAIXO";
}

// Score Total = Viabilidade Técnica (VT) + Viabilidade Financeira (VF) + Impacto no SG (I), 3-15.
export function opportunityPriority(score: number): "ALTA" | "MEDIA" | "BAIXA" {
  if (score >= 12) return "ALTA";
  if (score >= 8) return "MEDIA";
  return "BAIXA";
}

export const BACKUP_SHIFT_LABELS: Record<string, string> = {
  AUTOMATICO_12H: "Automático (12:00)",
  AUTOMATICO_16H: "Automático (16:00)",
  MANUAL: "Manual",
};

export const BACKUP_STATUS_LABELS: Record<string, string> = {
  CONCLUIDO: "Concluído",
  FALHA: "Falha",
  PENDENTE: "Pendente",
};

export const BACKUP_STATUS_COLORS: Record<string, string> = {
  CONCLUIDO: "bg-green-100 text-green-700",
  FALHA: "bg-red-100 text-red-700",
  PENDENTE: "bg-amber-100 text-amber-700",
};

export const RESTORATION_TEST_RESULT_LABELS: Record<string, string> = {
  INTEGRO: "Íntegro",
  FALHA: "Falha",
};

// =========================================================================
// WORKFLOW — EQUIPAMENTOS
// =========================================================================

export const EQUIPMENT_CATEGORY_LABELS: Record<string, string> = {
  EQUIPAMENTO: "Equipamento",
  PADRAO_REFERENCIA: "Padrão de Referência",
  MATERIAL_REFERENCIA_CERTIFICADO: "Material de Referência Certificado (MRC)",
  SOFTWARE: "Software",
};

export const EQUIPMENT_LOCATION_LABELS: Record<string, string> = {
  CAMPO: "Campo",
  LABORATORIO: "Laboratório",
  CAMPO_LABORATORIO: "Campo / Laboratório",
};

export const EQUIPMENT_STATUS_LABELS: Record<string, string> = {
  EM_USO: "Em Uso",
  APTO: "Apto",
  EM_MANUTENCAO: "Em Manutenção",
  EM_CALIBRACAO: "Em Calibração",
  FORA_DE_USO: "Fora de Uso (Interditado)",
};

export const EQUIPMENT_STATUS_COLORS: Record<string, string> = {
  EM_USO: "bg-green-100 text-green-700",
  APTO: "bg-green-100 text-green-700",
  EM_MANUTENCAO: "bg-amber-100 text-amber-700",
  EM_CALIBRACAO: "bg-amber-100 text-amber-700",
  FORA_DE_USO: "bg-red-100 text-red-700",
};

export const CALIBRATION_OPINION_LABELS: Record<string, string> = {
  APROVADO: "Aprovado para Uso",
  APROVADO_COM_RESTRICAO: "Aprovado com Restrição / Fator de Correção",
  REPROVADO_INTERDITAR: "Reprovado — Interditar",
};

export const CALIBRATION_OPINION_COLORS: Record<string, string> = {
  APROVADO: "bg-green-100 text-green-700",
  APROVADO_COM_RESTRICAO: "bg-amber-100 text-amber-700",
  REPROVADO_INTERDITAR: "bg-red-100 text-red-700",
};

export const VERIFICATION_RESULT_LABELS: Record<string, string> = {
  CONFORME: "Conforme",
  NAO_CONFORME: "Não Conforme",
};

export const VERIFICATION_RESULT_COLORS: Record<string, string> = {
  CONFORME: "bg-green-100 text-green-700",
  NAO_CONFORME: "bg-red-100 text-red-700",
};

export const MAINTENANCE_TYPE_LABELS: Record<string, string> = {
  PREVENTIVA: "Preventiva",
  CORRETIVA: "Corretiva",
};

export const MAINTENANCE_EXECUTOR_LABELS: Record<string, string> = {
  INTERNO: "Equipe Interna",
  EMPRESA_TERCEIRIZADA: "Empresa Terceirizada",
};

export const MAINTENANCE_POST_CHECK_LABELS: Record<string, string> = {
  NAO_EXIGE: "Não exige (liberar equipamento)",
  EXIGE_VERIFICACAO_INTERNA: "Exige Verificação Interna",
  EXIGE_NOVA_CALIBRACAO: "Exige Nova Calibração",
};

export const MAINTENANCE_STATUS_LABELS: Record<string, string> = {
  PROGRAMADA: "Programada",
  EM_ANDAMENTO: "Em Andamento",
  CONCLUIDA: "Concluída",
  ATRASADA: "Atrasada",
};

export const MAINTENANCE_STATUS_COLORS: Record<string, string> = {
  PROGRAMADA: "bg-blue-100 text-blue-700",
  EM_ANDAMENTO: "bg-amber-100 text-amber-700",
  CONCLUIDA: "bg-green-100 text-green-700",
  ATRASADA: "bg-red-100 text-red-700",
};

// Situação de prazo de calibração para o Programa de Calibração (cálculo
// automático a partir de nextCalibrationAt do último certificado aprovado).
export function calibrationDeadlineStatus(nextCalibrationAt: Date | string | null): { label: string; color: string } {
  if (!nextCalibrationAt) return { label: "Não Calibrado", color: "bg-gray-100 text-gray-600" };
  const next = new Date(nextCalibrationAt);
  const now = new Date();
  const diffDays = Math.ceil((next.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: "Vencido (Atrasado)", color: "bg-red-100 text-red-700" };
  if (diffDays <= 30) return { label: `Vence em ${diffDays} dias`, color: "bg-amber-100 text-amber-700" };
  return { label: "No Prazo", color: "bg-green-100 text-green-700" };
}

// =========================================================================
// WORKFLOW — PROCESSO PRODUTIVO
// =========================================================================

export const SERVICE_ORDER_STATUS_LABELS: Record<string, string> = {
  AGUARDANDO_ANALISE_CRITICA: "Aguardando Análise Crítica",
  APROVADA: "Aprovada",
  AGENDADA_FUTURA: "Agendada (Futura)",
  CANCELADA: "Cancelada",
};

export const SERVICE_ORDER_STATUS_COLORS: Record<string, string> = {
  AGUARDANDO_ANALISE_CRITICA: "bg-amber-100 text-amber-700",
  APROVADA: "bg-green-100 text-green-700",
  AGENDADA_FUTURA: "bg-blue-100 text-blue-700",
  CANCELADA: "bg-gray-100 text-gray-600",
};

export const CONTRACT_FREQUENCY_LABELS: Record<string, string> = {
  PONTUAL: "Pontual / Único",
  MENSAL: "Mensal",
  TRIMESTRAL: "Trimestral",
  SEMESTRAL: "Semestral",
  ANUAL: "Anual",
};

export const TEST_MATRIX_LABELS: Record<string, string> = {
  EMISSOES_ATMOSFERICAS: "Emissões Atmosféricas",
  QUALIDADE_AR: "Qualidade do Ar",
  RUIDO_AMBIENTAL: "Ruído Ambiental",
};

export const FIELD_COLLECTION_STATUS_LABELS: Record<string, string> = {
  AGENDADA: "Agendada",
  CONCLUIDA: "Concluída",
};

export const FIELD_COLLECTION_STATUS_COLORS: Record<string, string> = {
  AGENDADA: "bg-blue-100 text-blue-700",
  CONCLUIDA: "bg-green-100 text-green-700",
};

export const RINGELMANN_GRADE_LABELS: Record<string, string> = {
  PADRAO_0: "Padrão 0 — 0%",
  PADRAO_1: "Padrão 1 — 20%",
  PADRAO_2: "Padrão 2 — 40%",
  PADRAO_3: "Padrão 3 — 60%",
  PADRAO_4: "Padrão 4 — 80%",
  PADRAO_5: "Padrão 5 — 100%",
};

export const SAMPLE_DESTINATION_LABELS: Record<string, string> = {
  INTERNA: "Interna (AirTech)",
  SUBCONTRATADA: "Subcontratada",
};

export const SAMPLE_INTEGRITY_LABELS: Record<string, string> = {
  INTEGRA: "Íntegra / Adequada",
  ANOMALIA: "Anomalia / Desvio na Amostra",
  ENVIADA_SUBCONTRATADO: "Enviada para Laboratório Subcontratado",
};

export const SAMPLE_INTEGRITY_COLORS: Record<string, string> = {
  INTEGRA: "bg-green-100 text-green-700",
  ANOMALIA: "bg-red-100 text-red-700",
  ENVIADA_SUBCONTRATADO: "bg-blue-100 text-blue-700",
};

export const SAMPLE_DISPOSAL_LABELS: Record<string, string> = {
  GUARDADA: "Guardada (Contraprova)",
  DESCARTADA: "Descartada",
  DEVOLVIDA: "Devolvida ao Cliente",
  ENVIADA_SUBCONTRATADO: "Enviada para Subcontratado",
};

export const PRODUCTION_PROCESS_STATUS_LABELS: Record<string, string> = {
  EM_ANDAMENTO: "Em Andamento",
  AGUARDANDO_APROVACAO: "Aguardando Aprovação",
  EMITIDO: "Emitido",
  ENTREGUE: "Entregue",
};

export const PRODUCTION_PROCESS_STATUS_COLORS: Record<string, string> = {
  EM_ANDAMENTO: "bg-blue-100 text-blue-700",
  AGUARDANDO_APROVACAO: "bg-amber-100 text-amber-700",
  EMITIDO: "bg-purple-100 text-purple-700",
  ENTREGUE: "bg-green-100 text-green-700",
};

// Parâmetros por matriz (CONAMA 506/2024, CONAMA 382/436, NBR 10151) usados
// na Análise Crítica de Pedidos para seleção dinâmica Campo vs. Laboratório.
export const MATRIX_PARAMETER_PRESETS: Record<string, string[]> = {
  EMISSOES_ATMOSFERICAS: ["PTS", "MP10", "MP2,5", "SO2", "NOx", "O3", "CO", "Pb", "HCl", "Metais", "O2", "CO2"],
  QUALIDADE_AR: ["PTS", "MP10", "MP2,5", "SO2", "NO2", "O3", "CO", "Pb"],
  RUIDO_AMBIENTAL: ["LAeq", "L10", "L90", "LAFmax", "LAFmin"],
};
