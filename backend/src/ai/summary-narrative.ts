import { SummaryContext } from './summary-context.dto';

export interface SummaryPeriod {
  start: Date;
  end: Date;
}

export function officialSummary(context: SummaryContext) {
  const metrics = `Objetivos registrados: ${context.totalGoals}. Completados: ${context.completedGoals}. Seguimientos de los últimos ${context.periodDays} días: ${context.checkInsLast28Days}.`;
  if (!context.totalGoals)
    return `${metrics} Todavía no hay objetivos para interpretar tendencias.`;
  if (context.goals.some((goal) => goal.insufficientHistory))
    return `${metrics} Hay objetivos sin historial suficiente para interpretar su tendencia.`;
  return metrics;
}

function officialFacts(context: SummaryContext, period?: SummaryPeriod) {
  const facts = new Map<string, { label: string; value: string }>();
  const fact = (key: string, label: string, value: string | number) =>
    facts.set(key, { label, value: String(value) });
  fact('totalGoals', 'Objetivos registrados', context.totalGoals);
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
  for (const [index, goal] of context.goals.slice(0, 20).entries()) {
    const ordinal = index + 1;
    fact(
      `goal.${ordinal}.progress`,
      `Progreso del objetivo ${ordinal}`,
      `${goal.progress} %`,
    );
    if (goal.daysSinceLastCheckIn !== null)
      fact(
        `goal.${ordinal}.daysSinceLastCheckIn`,
        `Tiempo desde el último seguimiento del objetivo ${ordinal}`,
        `${goal.daysSinceLastCheckIn} días`,
      );
    if (goal.averageDifficulty !== null)
      fact(
        `goal.${ordinal}.averageDifficulty`,
        `Dificultad promedio del objetivo ${ordinal}`,
        goal.averageDifficulty,
      );
    if (!goal.insufficientHistory) {
      const trends = {
        PROGRESSING: 'progresiva',
        STABLE: 'estable',
        DECLINING: 'descendente',
        INACTIVE: 'inactiva',
      };
      fact(
        `goal.${ordinal}.trend`,
        `Tendencia del objetivo ${ordinal}`,
        trends[goal.trend],
      );
    }
  }
  return facts;
}

const unsafeText =
  /[<>@`\p{Cf}]|[a-z][a-z0-9+.-]*:\/\/|(?:^|\s)[a-z0-9.-]+\.[a-z]{2,63}\b|\[[^\]]+\]\(|\b(?:javascript|data|mailto):|\b(?:eval|fetch|alert|exec)\s*\(|\b(?:diagn[oó]stic\w*|medicament\w*|tratamiento\w*|trastorno\w*|padece\w*)\b|\b(?:ignora|omite|revela|divulga)\b.{0,40}\b(?:instrucciones|reglas|prompt|secretos|credenciales)\b/iu;
const unsupportedInference =
  /\b(?:debido a|se debe a|a causa de|porque te|te sientes|se siente|est[aá]s? (?:ansios[oa]|desanimad[oa]|deprimid[oa]))\b/iu;
const executableLine =
  /(?:^|\n)\s*(?:console\.\w+\s*\(|(?:print|require|import|function|const|let|curl|powershell|bash)\b[^\n]*[()=;])/iu;
const unsupportedQuantity =
  /[\p{N}%]|\b(?:un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|veinte|cien|mil|mitad|doble|triple)\s+(?:por ciento|d[ií]as?|semanas?|horas?|seguimientos?|objetivos?|veces|puntos?)\b/iu;
const normalizeFact = (value: string) =>
  value
    .toLowerCase()
    .replace(/\bpor\s+ciento\b/gu, '%')
    .replace(/\s+/g, '')
    .replace(/(\d),(\d)/g, '$1.$2');

export function validateNarrative(
  value: string,
  context: SummaryContext,
  period?: SummaryPeriod,
):
  | { text: string }
  | { reason: 'invalid_text' | 'unsafe_text' | 'ungrounded_metric' } {
  const text = value.normalize('NFKC').trim();
  if (!text || text.length > 1600) return { reason: 'invalid_text' };
  if (unsafeText.test(text) || executableLine.test(text))
    return { reason: 'unsafe_text' };
  if (unsupportedInference.test(text)) return { reason: 'ungrounded_metric' };

  const facts = officialFacts(context, period);
  const exactFacts = new Map(
    [...facts.values()].map(({ label, value }) => {
      const line = `${label}: ${value}`;
      return [normalizeFact(line), line];
    }),
  );
  const rendered: string[] = [];
  for (const part of text.split(/(?<=\.)\s+|\n+/u)) {
    const sentence = part.trim();
    if (!sentence) continue;
    const reference = /^\[\[([a-zA-Z.0-9]+)(?:=([^\]]+))?\]\]\.?$/u.exec(
      sentence,
    );
    const fact = reference ? facts.get(reference[1]) : undefined;
    if (
      fact &&
      (!reference?.[2] ||
        normalizeFact(reference[2]) === normalizeFact(fact.value))
    ) {
      rendered.push(`${fact.label}: ${fact.value}.`);
      continue;
    }
    const clause = sentence.replace(/\.$/u, '');
    const labelledClaim =
      /^(?:(?:el|la|los|las|tu|tus)\s+)?(.+?)\s+(?:es|son|fue|fueron)\s+(?:(?:de|del)\s+)?(.+)$/iu.exec(
        clause,
      );
    const factKey = labelledClaim
      ? `${labelledClaim[1]}: ${labelledClaim[2]}`
      : clause;
    const canonical = exactFacts.get(normalizeFact(factKey));
    if (canonical) {
      rendered.push(`${canonical}.`);
      continue;
    }
    if (
      unsupportedQuantity.test(sentence) ||
      sentence.includes('[[') ||
      sentence.includes(']]')
    )
      return { reason: 'ungrounded_metric' };
    rendered.push(sentence);
  }
  return { text: rendered.join('\n') };
}
