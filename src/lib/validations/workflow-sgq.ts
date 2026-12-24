import { z } from "zod";

const optionalString = z.string().trim().optional().nullable();
const optionalDate = z.coerce.date().optional().nullable();

// ---------------------------------------------------------------------
// Lista Mestra (Documentos da Qualidade)
// ---------------------------------------------------------------------
export const qualityDocumentSchema = z.object({
  code: z.string().trim().min(1, "Informe o código do documento."),
  name: z.string().trim().min(2, "Informe o nome do documento."),
  type: z.enum(["MANUAL", "PROCEDIMENTO", "INSTRUCAO_TRABALHO", "FORMULARIO", "POLITICA", "OUTRO"]),
  matrix: z.enum(["EMISSOES_ATMOSFERICAS", "QUALIDADE_AR", "RUIDO_AMBIENTAL", "SGQ"]).optional().nullable(),
  content: optionalString,
  externalLink: optionalString,
  vigenciaAt: optionalDate,
  nextRevisionAt: optionalDate,
  controlledCopies: z.array(z.object({ holder: z.string(), location: z.string().optional(), deliveredAt: z.string().optional() })).optional(),
  generateRevision: z.boolean().optional(),
});
export type QualityDocumentInput = z.infer<typeof qualityDocumentSchema>;

// ---------------------------------------------------------------------
// Controle de Documento Externo
// ---------------------------------------------------------------------
export const externalDocumentSchema = z.object({
  document: z.string().trim().min(2, "Informe o nome do documento externo."),
  controlledBy: optionalString,
  registeredAt: optionalDate,
  updatedAtReference: optionalDate,
  returnedAt: optionalDate,
  placeUsed: optionalString,
  externalLink: optionalString,
});
export type ExternalDocumentInput = z.infer<typeof externalDocumentSchema>;

// ---------------------------------------------------------------------
// Auditorias
// ---------------------------------------------------------------------
export const auditProgramSchema = z.object({
  year: z.coerce.number().int().min(2000),
  area: z.enum(["COLETA", "LABORATORIO"]),
  type: z.enum(["INTERNA", "EXTERNA"]),
  month: z.coerce.number().int().min(1).max(12),
  leadAuditorId: optionalString,
  status: z.enum(["PLANEJADA", "REALIZADA"]).default("PLANEJADA"),
});
export type AuditProgramInput = z.infer<typeof auditProgramSchema>;

export const auditPlanSchema = z.object({
  objective: optionalString,
  criteria: optionalString,
  auditTeam: optionalString,
  schedule: z
    .array(z.object({ dateTime: z.string().optional(), activity: z.string().optional(), responsible: z.string().optional() }))
    .optional(),
});
export type AuditPlanInput = z.infer<typeof auditPlanSchema>;

export const auditReportSchema = z.object({
  findings: z
    .array(
      z.object({
        requirement: z.string().optional(),
        verified: z.string().optional(),
        evidence: z.string().optional(),
        result: z.enum(["CONFORME", "NAO_CONFORME"]).optional(),
        action: z.string().optional(),
      }),
    )
    .optional(),
  summary: optionalString,
});
export type AuditReportInput = z.infer<typeof auditReportSchema>;

export const auditReportApproveSchema = z.object({});

// ---------------------------------------------------------------------
// Ensaio de Proficiência
// ---------------------------------------------------------------------
export const proficiencyScheduleSchema = z.object({
  matrix: z.enum(["EMISSOES_ATMOSFERICAS", "QUALIDADE_AR", "RUIDO_AMBIENTAL"]),
  testName: z.string().trim().min(1, "Informe o ensaio."),
  method: optionalString,
  provider: optionalString,
  accredited: z.boolean().default(false),
  frequency: optionalString,
  year: z.coerce.number().int().min(2000),
  status: z.enum(["PLANEJADA", "EM_EXECUCAO", "REALIZADO"]).optional().nullable(),
});
export type ProficiencyScheduleInput = z.infer<typeof proficiencyScheduleSchema>;

export const proficiencyReportSchema = z.object({
  round: optionalString,
  provider: optionalString,
  matrix: z.enum(["EMISSOES_ATMOSFERICAS", "QUALIDADE_AR", "RUIDO_AMBIENTAL"]),
  parameter: z.string().trim().min(1, "Informe o parâmetro."),
  method: optionalString,
  labCode: optionalString,
  assignedValue: z.coerce.number().optional().nullable(),
  labResult: z.coerce.number().optional().nullable(),
  zScore: z.coerce.number().optional().nullable(),
  enIndex: z.coerce.number().optional().nullable(),
  evaluation: z.enum(["SATISFATORIO", "INSATISFATORIO"]),
  action: optionalString,
});
export type ProficiencyReportInput = z.infer<typeof proficiencyReportSchema>;

// ---------------------------------------------------------------------
// Treinamentos
// ---------------------------------------------------------------------
// 8 perguntas fixas do Monitoramento de Competência (TrainingRecord.competencyChecklist).
export const COMPETENCY_CHECKLIST_ITEMS = [
  "Regularidade no conselho de classe (CRQ/CREA)",
  "Cursando ou finalizou o curso na área correlatada",
  "Situação da CNH",
  "Colaborador foi declarado eficaz nas reciclagens obrigatórias",
  "Análise Crítica de Registros (Dupla checagem de relatórios emitidos e planilhas)",
  "Desempenho em Ensaios de Proficiência ou Comparações Interlaboratoriais.",
  "Ensaios Práticos Internos (Replicadas com amostras de controle ou MRC).",
  "Auditoria de Testemunho acompanhamento direto na execução",
] as const;

export const trainingRecordSchema = z.object({
  employeeId: z.string().min(1, "Selecione o colaborador."),
  trainings: z
    .array(z.object({ topic: z.string().optional(), type: z.string().optional(), place: z.string().optional(), date: z.string().optional(), effective: z.boolean().optional() }))
    .optional(),
  supervisions: z
    .array(z.object({ activity: z.string().optional(), opinion: z.string().optional(), notes: z.string().optional() }))
    .optional(),
  competencyChecklist: z
    .array(z.object({ item: z.string().optional(), conformity: z.string().optional() }))
    .optional(),
  competencyOpinion: optionalString,
  conclusion: z.enum(["APROVADO", "REPROVADO"]).optional().nullable(),
});
export type TrainingRecordInput = z.infer<typeof trainingRecordSchema>;

export const personnelAuthorizationSchema = z.object({
  employeeId: z.string().min(1, "Selecione o colaborador."),
  role: optionalString,
  education: optionalString,
  authorizedActivity: z.string().trim().min(1, "Informe a atividade autorizada."),
  authorizedAt: optionalDate,
  status: z.enum(["AUTORIZADO", "EM_SUPERVISAO"]).default("EM_SUPERVISAO"),
  trainingRecordId: optionalString,
});
export type PersonnelAuthorizationInput = z.infer<typeof personnelAuthorizationSchema>;

// 7 atividades específicas que podem ser selecionadas em "Outras Autorizações Específicas" (Employee.specificAuthorizations).
export const SPECIFIC_AUTHORIZATION_ITEMS = [
  { key: "AMOSTRAGEM_CAMPO", label: "Realizar a Amostragem em Campo (Coleta de Emissões Atmosféricas)" },
  { key: "OPERAR_EQUIPAMENTOS_CRITICOS", label: "Operar Equipamentos Críticos e realizar Calibrações de Campo" },
  { key: "ENSAIOS_BANCADA", label: "Realizar Ensaios e Análises de Bancada Laboratorial" },
  { key: "ELABORAR_RELATORIOS", label: "Elaborar Relatórios de Ensaio e Relatórios de Amostragem" },
  { key: "SIGNATARIO_AUTORIZADO", label: "SIGNATÁRIO AUTORIZADO: Realizar análise crítica de dados e assinar Laudos/Relatórios" },
  { key: "APOIO_COMPRAS_PROPOSTAS", label: "Executar Atividades de Apoio (Compras / Elaboração de Propostas e Contratos)" },
  { key: "OPERAR_SISTEMA_GESTAO", label: "Operar o Sistema de Gestão da Informação Laboratorial." },
] as const;

export const employeeSpecificAuthorizationsSchema = z.object({
  specificAuthorizations: z.array(z.string()).optional(),
});

// ---------------------------------------------------------------------
// Pesquisa de Satisfação
// ---------------------------------------------------------------------
export const satisfactionSurveySchema = z.object({
  clientId: z.string().min(1, "Selecione o cliente."),
  proposalId: optionalString,
});
export type SatisfactionSurveyInput = z.infer<typeof satisfactionSurveySchema>;

// Escala de 5 pontos usada nas perguntas 2 a 9 da pesquisa.
export const SATISFACTION_SCALE = ["SATISFEITO", "MUITO_SATISFEITO", "REGULAR", "INSATISFEITO", "MUITO_INSATISFEITO"] as const;

export const SATISFACTION_QUESTIONS = [
  { key: "referralSource", label: "Como conheceu a AirTech?", type: "referral" },
  { key: "attendance", label: "Atendimento", type: "scale" },
  { key: "proposalDeadline", label: "Prazo no envio da proposta", type: "scale" },
  { key: "proposalClarity", label: "Clareza e objetividade da proposta", type: "scale" },
  { key: "reportDeadline", label: "Prazo de envio do relatório", type: "scale" },
  { key: "reportClarity", label: "Clareza e objetividade do relatório", type: "scale" },
  { key: "technicalKnowledge", label: "Grau de conhecimento técnico demostrado pela equipe de atendimento", type: "scale" },
  { key: "serviceSatisfaction", label: "Grau de satisfação com os serviços fornecidos", type: "scale" },
  { key: "afterSales", label: "Atendimento pós-venda", type: "scale" },
] as const;

export const REFERRAL_SOURCE_OPTIONS = ["SITE", "REDE_SOCIAL", "INDICACAO_TERCEIROS", "OUTRO"] as const;

const scaleValue = z.enum(SATISFACTION_SCALE);

export const satisfactionSurveyResponseSchema = z.object({
  referralSource: z.enum(REFERRAL_SOURCE_OPTIONS),
  referralSourceOther: optionalString,
  attendance: scaleValue,
  proposalDeadline: scaleValue,
  proposalClarity: scaleValue,
  reportDeadline: scaleValue,
  reportClarity: scaleValue,
  technicalKnowledge: scaleValue,
  serviceSatisfaction: scaleValue,
  afterSales: scaleValue,
  complaintsText: optionalString,
  suggestionsText: optionalString,
});
export type SatisfactionSurveyResponseInput = z.infer<typeof satisfactionSurveyResponseSchema>;

// ---------------------------------------------------------------------
// Reclamação
// ---------------------------------------------------------------------
export const complaintSchema = z.object({
  receivedAt: z.coerce.date(),
  clientId: optionalString,
  reportNumber: optionalString,
  channel: optionalString,
  description: z.string().trim().min(2, "Descreva a reclamação."),
});
export type ComplaintInput = z.infer<typeof complaintSchema>;

export const complaintAcknowledgeSchema = z.object({ acknowledgedAt: z.coerce.date() });

export const complaintEvaluationSchema = z.object({
  evaluation: z.enum(["PROCEDENTE", "IMPROCEDENTE"]),
  evaluationJustification: optionalString,
  investigatorId: optionalString,
});
export type ComplaintEvaluationInput = z.infer<typeof complaintEvaluationSchema>;

export const complaintCloseSchema = z.object({ finalOpinion: z.string().trim().min(2, "Informe o parecer final.") });

// ---------------------------------------------------------------------
// Trabalho Não Conforme
// ---------------------------------------------------------------------
export const nonConformingWorkSchema = z.object({
  identifiedAt: z.coerce.date(),
  sector: optionalString,
  origin: optionalString,
  affectedReference: optionalString,
  description: z.string().trim().min(2, "Descreva a não conformidade."),
  complaintId: optionalString,
});
export type NonConformingWorkInput = z.infer<typeof nonConformingWorkSchema>;

export const nonConformingWorkContainmentSchema = z.object({
  containmentActions: z.string().trim().min(2, "Descreva a ação de contenção imediata."),
  hadImpact: z.boolean(),
  affectedReports: optionalString,
});
export type NonConformingWorkContainmentInput = z.infer<typeof nonConformingWorkContainmentSchema>;

export const nonConformingWorkNotificationSchema = z.object({
  clientNotifiedAt: z.coerce.date(),
  revisedReport: optionalString,
});

export const nonConformingWorkDecisionSchema = z.object({
  authorizedById: z.string().min(1, "Selecione o responsável técnico."),
  authorizedAt: z.coerce.date(),
  recurrence: z.enum(["CORRECAO_PONTUAL", "REQUER_ACAO_CORRETIVA"]),
});
export type NonConformingWorkDecisionInput = z.infer<typeof nonConformingWorkDecisionSchema>;

// ---------------------------------------------------------------------
// Ação Corretiva
// ---------------------------------------------------------------------
export const correctiveActionSchema = z.object({
  origin: z.enum(["AUDITORIA", "AVALIACAO_EXTERNA_CGCRE", "TNC", "RECLAMACAO", "ENSAIO_PROFICIENCIA", "GERENCIA", "OUTROS"]),
  externalReference: optionalString,
  nonConformingWorkId: optionalString,
  complaintId: optionalString,
  proficiencyReportId: optionalString,
  openedAt: z.coerce.date(),
  description: z.string().trim().min(2, "Descreva a ação corretiva."),
});
export type CorrectiveActionInput = z.infer<typeof correctiveActionSchema>;

export const CORRECTIVE_ACTION_PLAN_STATUS = ["INICIADA", "ANDAMENTO", "FINALIZADA"] as const;

export const correctiveActionAnalysisSchema = z.object({
  rootCauseAnalysis: z.string().trim().min(2, "Descreva a análise de causa raiz."),
  scopeReview: z.boolean(),
  scopeReviewNote: optionalString,
  actions: z
    .array(
      z.object({
        action: z.string().optional(),
        responsibleId: z.string().optional(),
        deadline: z.string().optional(),
        completedAt: z.string().optional(),
        status: z.enum(CORRECTIVE_ACTION_PLAN_STATUS).optional(),
      }),
    )
    .optional(),
});
export type CorrectiveActionAnalysisInput = z.infer<typeof correctiveActionAnalysisSchema>;

export const correctiveActionEffectivenessSchema = z.object({
  effectivenessAt: z.coerce.date(),
  effectivenessEvidence: z.string().trim().min(2, "Descreva as evidências de verificação."),
  effectiveness: z.enum(["EFICAZ", "NAO_EFICAZ"]),
});
export type CorrectiveActionEffectivenessInput = z.infer<typeof correctiveActionEffectivenessSchema>;

// Reabrir/editar uma ação corretiva já encerrada: a versão anterior é arquivada como revisão.
export const correctiveActionReviseSchema = z.object({});

// ---------------------------------------------------------------------
// Risco e Oportunidades (FOR-003) - Matriz GUT / pontuação VT+VF+I
// ---------------------------------------------------------------------
export const riskRecordSchema = z.object({
  event: z.string().trim().min(2, "Descreva o risco técnico (evento indesejado)."),
  cause: optionalString,
  gravity: z.coerce.number().int().min(1).max(5),
  urgency: z.coerce.number().int().min(1).max(5),
  tendency: z.coerce.number().int().min(1).max(5),
  mitigationAction: optionalString,
  responsibleId: optionalString,
  deadline: optionalString,
  status: z.enum(["NAO_INICIADO", "EM_ANDAMENTO", "CONCLUIDO", "CONTINUO"]).optional(),
  effectivenessMethod: optionalString,
  effectivenessResult: z
    .union([z.enum(["EFICAZ_MITIGADO", "PARCIALMENTE_EFICAZ", "INEFICAZ_RECORRENTE", "MONITORAMENTO_CONTINUO", "AINDA_NAO_AVALIADO"]), z.literal("")])
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
});
export type RiskRecordInput = z.infer<typeof riskRecordSchema>;

export const opportunityRecordSchema = z.object({
  title: z.string().trim().min(2, "Descreva a oportunidade identificada."),
  expectedGain: optionalString,
  implementationPlan: optionalString,
  actionPlanDetail: optionalString,
  technicalViability: z.coerce.number().int().min(1).max(5),
  financialViability: z.coerce.number().int().min(1).max(5),
  sgImpact: z.coerce.number().int().min(1).max(5),
  responsibleId: optionalString,
  status: z.enum(["NAO_INICIADO", "EM_ANDAMENTO", "CONCLUIDO"]).optional(),
});
export type OpportunityRecordInput = z.infer<typeof opportunityRecordSchema>;

// ---------------------------------------------------------------------
// Controle de Backups
// ---------------------------------------------------------------------
export const backupPolicySchema = z.object({
  enabled: z.boolean(),
  time1: z.string().trim().min(1),
  time2: z.string().trim().min(1),
});
export type BackupPolicyInput = z.infer<typeof backupPolicySchema>;

export const restorationTestSchema = z.object({
  backupLogId: z.string().min(1, "Selecione o backup testado."),
  testedAt: z.coerce.date(),
  result: z.enum(["INTEGRO", "FALHA"]),
  notes: optionalString,
});
export type RestorationTestInput = z.infer<typeof restorationTestSchema>;
