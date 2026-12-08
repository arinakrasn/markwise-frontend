import { icon } from './icons.js';

export const escapeText = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

const subjectIcons = { Biology: 'flask', Physics: 'bolt', Geography: 'globe' };
const legend = [
  ['credited', 'Credited'],
  ['vague', 'Needs precision'],
  ['error', 'Error'],
];

const labels = {
  credited: 'Credited',
  vague: 'Needs precision',
  error: 'Error',
};

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function subjectIcon(subject) {
  return icon(subjectIcons[subject] ?? 'question', 15);
}

function pageHeading(title, description, action = '') {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div>${action}</div>`;
}

function writingTip(text) {
  return `<aside class="tip-card">
    <span class="tip-icon">${icon('bulb', 21)}</span>
    <div><h3>Writing tip</h3><p>${escapeText(text)}</p></div>
  </aside>`;
}

function markingLegend() {
  return `<div class="legend"><span>Feedback key</span><ul>${legend.map(([type, label]) =>
    `<li><i class="legend-swatch ${type}"></i>${label}</li>`,
  ).join('')}</ul></div>`;
}

function emptyFeedback() {
  return `<div class="feedback-empty">
    <div class="feedback-art" aria-hidden="true">
      <div class="art-disc"></div>
      <div class="art-sheet art-back"></div>
      <div class="art-sheet art-front"><i></i><i></i><i></i></div>
      <div class="art-check">${icon('check', 23)}</div>
      <span class="art-sparkle art-sparkle-one">✦</span><span class="art-sparkle art-sparkle-two">✧</span>
      <span class="art-dot"></span>
    </div>
    <h3>Your feedback will appear here</h3>
    <p>Check your answer to see your score, which marks you earned, and how to improve.</p>
  </div>`;
}

function renderHighlights(answer, annotations) {
  let cursor = 0;
  const parts = [];
  const sorted = [...annotations].sort((first, second) => first.start - second.start);
  for (const { start, end, type, tip } of sorted) {
    if (!Object.hasOwn(labels, type) || !Number.isInteger(start) || !Number.isInteger(end)
      || start < cursor || start >= end || end > answer.length) continue;
    parts.push(escapeText(answer.slice(cursor, start)));
    parts.push(`<button type="button" class="highlight ${type}" data-action="annotation" aria-pressed="false"
      aria-label="${escapeText(`${answer.slice(start, end)}. ${labels[type]}. ${tip}`)}">${escapeText(answer.slice(start, end))}<span class="annotation-tooltip" aria-hidden="true"><strong>${labels[type]}</strong>${escapeText(tip)}</span></button>`);
    cursor = end;
  }
  parts.push(escapeText(answer.slice(cursor)));
  return parts.join('');
}

export function feedbackBody(attempts) {
  const attempt = attempts.at(-1);
  if (!attempt) return emptyFeedback();
  const change = attempts.length > 1 ? attempt.score - attempts.at(-2).score : 0;
  const changeText = change === 0 ? '' : `<span class="score-change ${change < 0 ? 'lower' : ''}">${change > 0 ? '+' : '−'}${Math.abs(change)} ${Math.abs(change) === 1 ? 'mark' : 'marks'}</span>`;
  const percent = Math.max(0, Math.min(100, Math.round((attempt.score / attempt.maxMarks) * 100))) || 0;
  const points = attempt.points.map(({ earned, label, tip }) => `<li class="mark-point">
    <span class="point-icon ${earned ? 'earned' : 'missed'}">${icon(earned ? 'check' : 'minus', 15)}</span>
    <div><strong>${escapeText(label)}</strong><span class="point-status ${earned ? 'earned' : 'missed'}">${earned ? 'Earned' : 'Missed'}</span>
    ${earned ? '' : `<p>${escapeText(tip)}</p>`}</div>
  </li>`).join('');
  return `<div class="feedback-filled">
    <div class="score-card">
      <div class="score-ring" style="--percent: ${percent}%"><span>${escapeText(attempt.score)}<small>/${escapeText(attempt.maxMarks)}</small></span></div>
      <div><h3>Your score</h3><p>Attempt ${attempts.length}</p>${changeText}</div>
    </div>
    <div class="point-header"><h3>Marking points</h3><span>${plural(attempt.points.filter((point) => point.earned).length, 'point')} earned</span></div>
    <ul class="point-list">${points}</ul>
    <button type="button" class="button button-plain rewrite-button" data-action="rewrite">${icon('pen', 17)} Rewrite answer</button>
  </div>`;
}

export function markedAnswer(attempt, draft) {
  if (!attempt) return '';
  return `<section class="marked-answer" aria-labelledby="marked-heading">
    <p class="mobile-score">Score <strong>${escapeText(attempt.score)}/${escapeText(attempt.maxMarks)}</strong></p>
    <div class="marked-heading"><h3 id="marked-heading">Marked answer</h3><span id="draft-version">${draft === attempt.answer ? 'Latest check' : 'Previous draft'}</span></div>
    <p class="annotation-hint" id="annotation-hint">${attempt.annotations.length ? 'Hover, focus, or tap a highlight for a tip.' : 'See the marking points for ways to improve your answer.'}</p>
    <div class="marked-text">${renderHighlights(attempt.answer, attempt.annotations)}</div>
  </section>`;
}

export function practiceView(question, draft, attempts, model, mode) {
  const attempt = attempts.at(-1);
  const showModel = model.open && model.text !== undefined;
  const modelLabel = showModel ? 'Hide model answer' : 'Reveal model answer';
  return `${pageHeading('Practice room', 'Practise extended answers and see exactly where you pick up marks.',
    `<a class="button button-secondary browse-button" href="#questions">${icon('library', 18)} Browse questions</a>`)}
  <div class="practice-grid">
    <div class="practice-main">
      <section class="card question-card" aria-labelledby="question-heading">
        <div class="question-content">
          <div class="question-top"><span class="question-kicker">${icon('question', 16)} PRACTICE QUESTION</span><span class="marks-badge">${escapeText(question.marks)} marks</span></div>
          <h2 id="question-heading">${escapeText(question.prompt)}</h2>
          <div class="question-meta">
            <span class="subject-badge">${subjectIcon(question.subject)}${escapeText(question.subject)}</span>
            <span>${escapeText(question.topic)}</span>
            <span class="question-meta-dot"></span>
            <span class="question-time">${icon('clock', 15)} ${escapeText(question.minutes)} min</span>
          </div>
        </div>
      </section>
      <section class="card editor-card" aria-labelledby="answer-heading">
        <div class="editor-title">
          <div class="section-title"><span class="section-icon">${icon('pen', 19)}</span><h2 id="answer-heading"><label for="answer">Your answer</label></h2></div>
          <span class="draft-status" id="draft-status" aria-live="polite">${icon('check', 15)} <span></span></span>
        </div>
        <p class="editor-hint" id="answer-hint">${escapeText(question.guidance)}</p>
        <form id="answer-form">
          <div class="editor-box">
            <textarea id="answer" aria-describedby="answer-hint" placeholder="Start writing your answer here…" maxlength="5000">${draft.startsWith('\n') ? '\n' : ''}${escapeText(draft)}</textarea>
            <div class="editor-meta"><span id="word-count">0 words</span>${mode && question.sample ? `<button class="text-button" type="button" data-action="sample">${icon('sparkles', 15)} Try a sample answer</button>` : ''}</div>
          </div>
          <p class="form-message" id="form-message" role="alert" hidden></p>
          <div class="editor-actions">
            <button type="submit" class="button button-primary" id="check-answer">${icon('sparkles', 18)} <span>${attempt ? 'Re-check answer' : 'Check answer'}</span></button>
            <button type="button" class="button button-plain model-button" data-action="model" aria-expanded="${showModel}" aria-controls="model-panel">${icon(showModel ? 'eyeOff' : 'eye', 18)} ${modelLabel}</button>
          </div>
        </form>
        <div class="model-panel" id="model-panel" ${showModel ? '' : 'hidden'}>
          ${showModel ? `<h3>Model answer</h3><p>${escapeText(model.text)}</p>` : ''}
        </div>
        ${markedAnswer(attempt, draft)}
      </section>
    </div>
    <div class="practice-aside">
      <section class="card feedback-card" aria-labelledby="feedback-heading">
        <header class="feedback-header"><div class="section-title"><span class="section-icon">${icon('clipboard', 20)}</span><h2 id="feedback-heading">Feedback</h2></div><p>Mark scheme breakdown</p></header>
        <div id="feedback-body">${feedbackBody(attempts)}</div>
        ${markingLegend()}
      </section>
      ${question.tip ? writingTip(question.tip) : ''}
    </div>
  </div>`;
}

export function questionBankView(questions, selectedSubject, search) {
  const subjects = [...new Set(questions.map(({ subject }) => subject))].sort();
  return `${pageHeading('Question bank', 'Find an exam-style question and practise a topic you want to improve.')}
    <section aria-label="Question filters" class="bank-controls">
      <div class="filter-list">${['All subjects', ...subjects].map((subject) => `<button type="button" class="filter-button" data-action="filter" data-subject="${escapeText(subject)}" aria-pressed="${selectedSubject === subject}">${escapeText(subject)}</button>`).join('')}</div>
      <label class="search-box">${icon('search', 18)}<span class="sr-only">Search questions</span><input type="search" id="question-search" value="${escapeText(search)}" placeholder="Search questions…"></label>
    </section>
    <div id="question-results">${questionResults(questions, selectedSubject, search)}</div>`;
}

export function questionResults(questions, selectedSubject, search) {
  const tokens = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const visible = questions.filter((question) => {
    const searchable = [question.prompt, question.topic, question.command, question.subject].join(' ').toLowerCase();
    return (selectedSubject === 'All subjects' || question.subject === selectedSubject) && tokens.every((token) => searchable.includes(token));
  });
  if (!visible.length) {
    return `<div class="card list-empty"><span class="section-icon">${icon('search')}</span><h2>No matching questions</h2><p>Try a different keyword or subject.</p><button type="button" class="button button-secondary" data-action="reset-filters">Clear filters</button></div>`;
  }
  return `<p class="result-count" aria-live="polite">${plural(visible.length, 'question')}</p><div class="bank-grid">${visible.map((question) => `
    <article class="card bank-card">
      <div class="bank-card-top"><span class="subject-badge">${subjectIcon(question.subject)}${escapeText(question.subject)}</span><span class="marks-badge">${escapeText(question.marks)} marks</span></div>
      <p class="bank-topic">${escapeText(question.topic)} · ${escapeText(question.command)}</p>
      <h2>${escapeText(question.prompt)}</h2>
      <div class="bank-card-footer"><span class="question-time">${icon('clock', 16)} ${escapeText(question.minutes)} min</span><a class="button button-secondary" href="#practice/${encodeURIComponent(question.id)}">Practise question</a></div>
    </article>`).join('')}</div>`;
}

function progressBar(label, detail, percentage, type = '') {
  return `<div class="progress-row ${type}"><div><strong>${escapeText(label)}</strong><span>${escapeText(detail)}</span></div><div class="progress-track"><span style="width:${Math.max(0, Math.min(100, percentage))}%"></span></div></div>`;
}

function metric(name, value, glyph) {
  return `<article class="card metric"><span class="section-icon">${icon(glyph)}</span><span>${name}</span><strong>${value}</strong></article>`;
}

export function progressView(attempts) {
  const heading = pageHeading('My progress', 'Follow your scores and see which topics need more practice.');
  if (!attempts.length) {
    return `${heading}<div class="progress-metrics">${metric('Answers checked', '0', 'clipboard')}${metric('Average score', '—', 'target')}${metric('Topics practised', '0', 'layers')}</div>
      <div class="card list-empty progress-empty"><span class="section-icon">${icon('chart', 24)}</span><h2>Your progress starts here</h2><p>Check an answer to start tracking your scores and common mistakes.</p><a class="button button-primary" href="#practice">Start practising</a></div>`;
  }
  const totals = attempts.reduce((total, attempt) => ({
    earned: total.earned + attempt.score,
    possible: total.possible + attempt.maxMarks,
  }), { earned: 0, possible: 0 });
  const average = Math.round((totals.earned / totals.possible) * 100) || 0;
  const topics = new Map();
  for (const attempt of attempts) {
    const topic = `${attempt.subject} / ${attempt.topic}`;
    if (!topics.has(topic)) topics.set(topic, []);
    topics.get(topic).push(attempt);
  }
  const topicRows = Array.from(topics, ([topic, results]) => {
    const possible = results.reduce((sum, item) => sum + item.maxMarks, 0);
    const earned = results.reduce((sum, item) => sum + item.score, 0);
    const percent = Math.round((earned / possible) * 100) || 0;
    return progressBar(topic, `${percent}% · ${plural(results.length, 'attempt')}`, percent);
  }).join('');
  const annotations = attempts.flatMap((attempt) => attempt.annotations);
  const vague = annotations.filter((item) => item.type === 'vague').length;
  const errors = annotations.filter((item) => item.type === 'error').length;
  const missed = attempts.flatMap((attempt) => attempt.points).filter((point) => !point.earned).length;
  const annotationRows = [
    ['Imprecise wording', vague, 'vague'],
    ['Factual errors', errors, 'error'],
    ['Missed marking points', missed, ''],
  ].map(([label, value, type]) => progressBar(label, value, (value / (Math.max(vague, errors, missed) || 1)) * 100, type)).join('');
  const date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
  const recent = [...attempts].reverse().slice(0, 8).map((attempt) => `<li><div><a href="#practice/${encodeURIComponent(attempt.questionId)}">${escapeText(attempt.prompt)}</a><span>${escapeText(attempt.subject)} · ${date.format(new Date(attempt.date))}</span></div><strong>${escapeText(attempt.score)}/${escapeText(attempt.maxMarks)}</strong></li>`).join('');
  return `${heading}
    <div class="progress-metrics">${metric('Answers checked', attempts.length, 'clipboard')}${metric('Average score', `${average}%`, 'target')}${metric('Topics practised', topics.size, 'layers')}</div>
    <div class="progress-grid">
      <section class="card progress-card"><div class="section-title"><span class="section-icon">${icon('layers')}</span><h2>Scores by topic</h2></div>${topicRows}</section>
      <section class="card progress-card"><div class="section-title"><span class="section-icon">${icon('target')}</span><h2>Common areas to improve</h2></div>${annotationRows}</section>
    </div>
    <section class="card progress-card recent-card"><div class="section-title"><span class="section-icon">${icon('clock')}</span><h2>Recent attempts</h2></div><ul>${recent}</ul></section>`;
}

export function loadError() {
  return `${pageHeading('Question workspace', 'Open a question to start practising.')}
    <div class="card list-empty"><span class="section-icon">${icon('alert')}</span><h2>Questions are unavailable</h2><p>Check your connection and try loading the questions again.</p><button class="button button-primary" data-action="retry" type="button">Try again</button></div>`;
}
