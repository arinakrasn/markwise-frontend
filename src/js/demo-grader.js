import { demoQuestions } from './questions.js';

function overlaps(first, second) {
  return first.start < second.end && second.start < first.end;
}

function matchAnnotations(answer, rules) {
  return rules.flatMap(({ type, pattern, tip }) =>
    [...answer.matchAll(new RegExp(pattern.source, `${pattern.flags}g`))].map((match) => ({
      type,
      start: match.index,
      end: match.index + match[0].length,
      tip,
    })),
  );
}

function findEvidence(sentences, groups, errors) {
  for (const sentence of sentences) {
    const matches = groups.map((pattern) => sentence[0].match(pattern));
    if (matches.some((match) => !match)) continue;
    const spans = matches.map((match) => ({
      start: sentence.index + match.index,
      end: sentence.index + match.index + match[0].length,
    }));
    if (!spans.some((span) => errors.some((error) => overlaps(span, error)))) {
      return spans;
    }
  }
  return [];
}

export function gradeDemoAnswer(questionId, answer) {
  const question = demoQuestions.find((item) => item.id === questionId);
  if (!question) throw new Error('Question not found');

  const annotations = matchAnnotations(answer, question.annotations);
  const errors = annotations.filter(({ type }) => type === 'error');
  const sentences = [...answer.matchAll(/[^.!?\n]+/g)];
  const points = question.points.map(({ label, tip, groups }) => {
    const evidence = findEvidence(sentences, groups, errors);
    for (const span of evidence) {
      if (!annotations.some((existing) => overlaps(span, existing))) {
        annotations.push({ ...span, type: 'credited', tip: label });
      }
    }
    return { label, tip, earned: evidence.length > 0 };
  });

  return {
    score: points.filter(({ earned }) => earned).length,
    maxMarks: question.marks,
    points,
    annotations: annotations.sort((first, second) => first.start - second.start),
  };
}
