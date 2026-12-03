import { SummaryContext } from './summary-context.dto';

export interface SummaryPeriod {
  start: Date;
  end: Date;
}

const interpretations = {
  OVERVIEW: 'Las métricas seleccionadas describen el seguimiento registrado.',
  NO_GOALS: 'Todavía no hay objetivos registrados para evaluar su evolución.',
  INSUFFICIENT_HISTORY:
    'El historial disponible es insuficiente para interpretar la evolución de la referencia.',
  PROGRESSING:
    'El objetivo de referencia muestra una tendencia progresiva en los registros disponibles.',
  STABLE:
    'El objetivo de referencia muestra una tendencia estable en los registros disponibles.',
  DECLINING:
    'El objetivo de referencia muestra una tendencia descendente en los registros disponibles.',
  INACTIVE:
    'El objetivo de referencia figura como inactivo según el seguimiento registrado.',
  COMPLETED: 'El objetivo de referencia figura como completado.',
  PAUSED: 'El objetivo de referencia figura como pausado.',
  CANCELLED:
    'El objetivo de referencia figura como cancelado y conserva su historial.',
} as const;

const recommendations = {
  REVIEW_RECORDS:
    'Revisa los registros disponibles antes de elegir el siguiente paso.',
  CONTINUE_TRACKING:
    'Registra el próximo seguimiento cuando tengas un avance que quieras documentar.',
  PLAN_NEXT_STEP:
    'Elige un paso pequeño y concreto para continuar el seguimiento de tus objetivos.',
  DEFINE_GOAL:
    'Si quieres iniciar un seguimiento, define primero un objetivo concreto.',
} as const;

type Interpretation = keyof typeof interpretations;
type Fact = { label: string; value: string; kind?: Interpretation };

export const summaryOutputSchema = {
  type: 'object',
  properties: {
    metricRefs: { type: 'array', items: { type: 'string' } },
    interpretation: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: Object.keys(interpretations) },
        evidence: { type: 'string' },
      },
      required: ['kind', 'evidence'],
      additionalProperties: false,
    },
    recommendation: { type: 'string', enum: Object.keys(recommendations) },
  },
  required: ['metricRefs', 'interpretation', 'recommendation'],
  additionalProperties: false,
};

export function officialSummary(context: SummaryContext) {
  const metrics = `Objetivos registrados: ${context.totalGoals}. Completados: ${context.completedGoals}. Seguimientos de los últimos ${context.periodDays} días: ${context.checkInsLast28Days}.`;
  if (!context.totalGoals)
    return `${metrics} Todavía no hay objetivos para interpretar tendencias.`;
  if (context.goals.some((goal) => goal.insufficientHistory))
    return `${metrics} Hay objetivos sin historial suficiente para interpretar su tendencia.`;
  return metrics;
}

export function officialFacts(context: SummaryContext, period?: SummaryPeriod) {
  const facts = new Map<string, Fact>();
  const fact = (
    key: string,
    label: string,
    value: string | number,
    kind?: Interpretation,
  ) => facts.set(key, { label, value: String(value), kind });
  fact(
    'totalGoals',
    'Objetivos registrados',
    context.totalGoals,
    context.totalGoals === 0 ? 'NO_GOALS' : undefined,
  );
  fact('completedGoals', 'Objetivos completados', context.completedGoals);
  fact('activeGoals', 'Objetivos activos', context.activeGoals);
  fact('pausedGoals', 'Objetivos pausados', context.pausedGoals);
  fact('cancelledGoals', 'Objetivos cancelados', context.cancelledGoals);
  fact('inactiveGoals', 'Objetivos inactivos', context.inactiveGoals);
  fact(
    'checkInsLast28Days',
    'Seguimientos del periodo',
    context.checkInsLast28Days,
  );
  fact('periodDays', 'Duración del periodo', `${context.periodDays} días`);
  fact('averageProgress', 'Progreso promedio', `${context.averageProgress} %`);
  fact('completionRate', 'Cumplimiento', `${context.completionRate} %`);
  fact(
    'checkInFrequencyPerWeek',
    'Seguimientos por semana',
    context.checkInFrequencyPerWeek,
  );
  if (period) {
    fact(
      'periodStart',
      'Inicio del periodo (UTC)',
      period.start.toISOString().slice(0, 10),
    );
    fact(
      'periodEnd',
      'Fin del periodo (UTC)',
      period.end.toISOString().slice(0, 10),
    );
  }
  const trends = {
    PROGRESSING: 'progresiva',
    STABLE: 'estable',
    DECLINING: 'descendente',
    INACTIVE: 'inactiva',
  };
  const states = {
    ACTIVE: 'activo',
    PAUSED: 'pausado',
    COMPLETED: 'completado',
    CANCELLED: 'cancelado',
  };
  for (const [index, goal] of context.goals.slice(0, 20).entries()) {
    const ordinal = index + 1;
    const key = `g${ordinal}`;
    fact(`${key}.p`, `Progreso del objetivo ${ordinal}`, `${goal.progress} %`);
    fact(
      `${key}.s`,
      `Estado del objetivo ${ordinal}`,
      states[goal.status],
      goal.status === 'ACTIVE' ? undefined : goal.status,
    );
    if (goal.daysSinceLastCheckIn !== null)
      fact(
        `${key}.d`,
        `Tiempo desde el último seguimiento del objetivo ${ordinal}`,
        `${goal.daysSinceLastCheckIn} días`,
      );
    if (goal.averageDifficulty !== null)
      fact(
        `${key}.f`,
        `Dificultad promedio del objetivo ${ordinal}`,
        goal.averageDifficulty,
      );
    if (goal.insufficientHistory)
      fact(
        `${key}.h`,
        `Historial del objetivo ${ordinal}`,
        'insuficiente',
        'INSUFFICIENT_HISTORY',
      );
    else
      fact(
        `${key}.t`,
        `Tendencia del objetivo ${ordinal}`,
        trends[goal.trend],
        goal.trend,
      );
  }
  return facts;
}

function exactObject(
  value: unknown,
  keys: string[],
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

function reject(reason: 'invalid_schema' | 'ungrounded_metric', rule: string) {
  return { reason, rule };
}

export function renderSummaryOutput(
  value: unknown,
  facts: Map<string, Fact>,
):
  | { text: string }
  | { reason: 'invalid_schema' | 'ungrounded_metric'; rule: string } {
  if (!exactObject(value, summaryOutputSchema.required))
    return reject('invalid_schema', 'root.expected_fields');
  const { metricRefs, interpretation, recommendation } = value;
  if (
    !Array.isArray(metricRefs) ||
    metricRefs.length > 6 ||
    !metricRefs.every((key: unknown) => typeof key === 'string')
  )
    return reject('invalid_schema', 'metricRefs.expected_key_array');
  if (!metricRefs.every((key: string) => facts.has(key)))
    return reject('ungrounded_metric', 'metricRefs.unknown_key');
  if (
    !exactObject(
      interpretation,
      summaryOutputSchema.properties.interpretation.required,
    )
  )
    return reject('invalid_schema', 'interpretation.expected_fields');
  const { kind, evidence } = interpretation;
  if (typeof kind !== 'string' || !Object.hasOwn(interpretations, kind))
    return reject('invalid_schema', 'interpretation.unknown_kind');
  if (typeof evidence !== 'string' || !facts.has(evidence))
    return reject('ungrounded_metric', 'interpretation.unknown_evidence');
  const supportingFact = facts.get(evidence)!;
  if (kind !== 'OVERVIEW' && supportingFact.kind !== kind)
    return reject('ungrounded_metric', 'interpretation.evidence_mismatch');
  if (
    typeof recommendation !== 'string' ||
    !Object.hasOwn(recommendations, recommendation)
  )
    return reject('invalid_schema', 'recommendation.unknown_choice');

  const selected = [...new Set<string>([...metricRefs, evidence])]
    .map((key) => facts.get(key)!)
    .map(({ label, value: official }) => `${label}: ${official}.`);
  return {
    text: [
      `Interpretación seleccionada por IA\n${interpretations[kind as Interpretation]} ${selected.join(' ')}`,
      `Sugerencia de seguimiento\n${recommendations[recommendation as keyof typeof recommendations]}`,
    ].join('\n\n'),
  };
}
