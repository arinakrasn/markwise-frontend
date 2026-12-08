import { getModelAnswer, gradeAnswer, isDemo, listQuestions } from './api.js';
import { icon } from './icons.js';
import { loadWorkspace, saveWorkspace } from './storage.js';
import { escapeText, feedbackBody, loadError, markedAnswer, practiceView, progressView, questionBankView, questionResults } from './ui.js';

const view = document.querySelector('#view');
const main = document.querySelector('#main');
const dialog = document.querySelector('#dialog');
const live = document.querySelector('#live');
const workspace = loadWorkspace();
const modelAnswers = new Map();
const pendingGrades = new Set();
const banners = new Map();
const mode = isDemo ? 'demo' : 'api';
const pages = { practice: 'Practice', questions: 'Question bank', progress: 'My progress' };

let questions = [];
let questionById = new Map();
let current = { page: 'practice', question: null };
let questionListState = 'loading';
let selectedSubject = 'All subjects';
let search = '';
let storageAvailable = true;

document.querySelectorAll('[data-icon]').forEach((element) => {
  const insideBrand = element.dataset.icon === 'logo';
  element.innerHTML = icon(element.dataset.icon, insideBrand ? 25 : 19);
});
document.querySelector('#mode-label').textContent = isDemo ? 'Demo mode' : 'API mode';

function persist() {
  storageAvailable = saveWorkspace(workspace);
  document.querySelector('.local-note span:last-child').textContent = storageAvailable
    ? 'Progress saved on this device' : 'Progress saved for this session';
}

function announce(message) {
  live.textContent = message;
}

function currentDraft(id) {
  return Object.hasOwn(workspace.drafts, id) ? workspace.drafts[id] : '';
}

function questionAttempts(id) {
  return workspace.attempts.filter((attempt) => attempt.questionId === id && attempt.mode === mode);
}

function showMessage(message) {
  const element = document.querySelector('#form-message');
  if (element) {
    element.hidden = !message;
    element.textContent = message || '';
  }
}

function renderEditorState() {
  const id = current.question.id;
  const draft = currentDraft(id);
  const words = draft.trim().split(/\s+/).filter(Boolean).length;
  const button = document.querySelector('#check-answer');
  const grading = pendingGrades.has(id);
  document.querySelector('#word-count').textContent = `${words} ${words === 1 ? 'word' : 'words'}`;
  document.querySelector('#draft-status').hidden = !draft;
  document.querySelector('#draft-status span').textContent = storageAvailable ? 'Draft saved' : 'Session draft';
  button.disabled = !draft.trim() || grading;
  button.setAttribute('aria-busy', String(grading));
  const latest = questionAttempts(id).at(-1);
  button.querySelector('span').textContent = grading ? 'Checking…' : latest ? 'Re-check answer' : 'Check answer';
  const draftVersion = document.querySelector('#draft-version');
  if (draftVersion && latest) draftVersion.textContent = latest.answer === draft ? 'Latest check' : 'Previous draft';
  showMessage(banners.get(id));
}

function readRoute() {
  const [path, rawId] = location.hash.slice(1).split('/');
  const page = Object.hasOwn(pages, path) ? path : 'practice';
  let requestedId;
  try {
    requestedId = rawId ? decodeURIComponent(rawId) : null;
  } catch {
    requestedId = null;
  }
  const question = page === 'practice' ? questionById.get(requestedId)
    ?? questionById.get(workspace.activeQuestionId) ?? questions[0] : null;
  if (question && question.id !== workspace.activeQuestionId) {
    workspace.activeQuestionId = question.id;
    persist();
  }
  return { page, question };
}

function renderRoute(focus = false) {
  current = readRoute();
  document.querySelector('#breadcrumb').textContent = pages[current.page];
  document.title = `${current.page === 'practice' ? 'Practice room' : pages[current.page]} · Markwise`;
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === current.page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  if (current.page === 'progress') view.innerHTML = progressView(workspace.attempts.filter((attempt) => attempt.mode === mode));
  else if (questionListState === 'error') view.innerHTML = loadError();
  else if (questionListState === 'loading') view.innerHTML = '<p class="loading">Loading practice questions…</p>';
  else if (current.page === 'questions') view.innerHTML = questionBankView(questions, selectedSubject, search);
  else if (current.question) {
    const id = current.question.id;
    view.innerHTML = practiceView(current.question, currentDraft(id), questionAttempts(id), modelAnswers.get(id) ?? {}, isDemo);
    renderEditorState();
  } else {
    view.innerHTML = '<div class="card list-empty"><h1>No questions available</h1><p>Check back for new practice questions.</p></div>';
  }
  if (focus) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

async function loadQuestions() {
  questionListState = 'loading';
  renderRoute();
  try {
    questions = await listQuestions();
    questionById = new Map(questions.map((question) => [question.id, question]));
    questionListState = 'ready';
  } catch {
    questionListState = 'error';
  }
  renderRoute();
}

function updateDraft(value) {
  const id = current.question.id;
  Object.defineProperty(workspace.drafts, id, { value, writable: true, enumerable: true, configurable: true });
  banners.delete(id);
  persist();
  renderEditorState();
}

function renderGrade(id) {
  if (current.question?.id !== id) return;
  const attempts = questionAttempts(id);
  const draft = currentDraft(id);
  document.querySelector('#feedback-body').innerHTML = feedbackBody(attempts);
  document.querySelector('.marked-answer')?.remove();
  document.querySelector('.editor-card').insertAdjacentHTML('beforeend', markedAnswer(attempts.at(-1), draft));
  renderEditorState();
}

async function submitAnswer(form) {
  const question = current.question;
  const answer = form.elements.answer.value;
  if (!question || !answer.trim() || pendingGrades.has(question.id)) return;
  const id = question.id;
  pendingGrades.add(id);
  banners.delete(id);
  renderEditorState();

  try {
    const result = await gradeAnswer(id, answer);
    workspace.attempts.push({
      ...result,
      questionId: id,
      subject: question.subject,
      topic: question.topic,
      prompt: question.prompt,
      answer,
      date: new Date().toISOString(),
      mode,
    });
    persist();
    renderGrade(id);
    if (current.question?.id === id) announce(`Answer checked. You earned ${result.score} out of ${result.maxMarks} marks.`);
  } catch {
    banners.set(id, 'Your answer could not be checked. Please try again.');
  } finally {
    pendingGrades.delete(id);
    if (current.question?.id === id) renderEditorState();
  }
}

function renderModel(button, model) {
  const panel = document.querySelector('#model-panel');
  const show = model.open && model.text !== undefined;
  panel.hidden = !show;
  panel.innerHTML = show ? `<h3>Model answer</h3><p>${escapeText(model.text)}</p>` : '';
  button.setAttribute('aria-expanded', String(show));
  button.innerHTML = `${icon(show ? 'eyeOff' : 'eye', 18)} ${show ? 'Hide model answer' : 'Reveal model answer'}`;
}

async function toggleModel(button) {
  const id = current.question.id;
  const model = modelAnswers.get(id) ?? { open: false, text: undefined };
  modelAnswers.set(id, model);
  if (model.text !== undefined) {
    model.open = !model.open;
    renderModel(button, model);
    return;
  }
  if (model.loading) return;

  model.loading = true;
  button.disabled = true;
  button.textContent = 'Loading model answer…';
  try {
    model.text = await getModelAnswer(id);
    model.open = true;
    banners.delete(id);
  } catch {
    banners.set(id, 'The model answer could not be loaded. Please try again.');
  } finally {
    model.loading = false;
    if (current.question?.id === id) {
      const activeButton = document.querySelector('.model-button');
      activeButton.disabled = false;
      renderModel(activeButton, model);
      showMessage(banners.get(id));
    }
  }
}

function fillSample() {
  const textarea = document.querySelector('#answer');
  textarea.value = current.question.sample;
  updateDraft(textarea.value);
  textarea.focus();
  textarea.selectionStart = textarea.selectionEnd = textarea.value.length;
}

function showDialog(title, contents) {
  dialog.innerHTML = `<div class="dialog-top"><h2 id="dialog-title">${title}</h2><form method="dialog"><button class="icon-button" aria-label="Close dialog">${icon('x')}</button></form></div>${contents}`;
  dialog.showModal();
}

function help() {
  const archive = window.MARKWISE_CONFIG?.sourceArchiveUrl;
  const download = archive ? `<a class="button button-secondary source-button" href="${escapeText(archive)}" download>${icon('folder', 18)} Download frontend source</a>` : '';
  showDialog('How it works', `<ol class="help-steps">
    <li><strong>Write an answer.</strong> Pick a question and respond in full sentences.</li>
    <li><strong>Check the breakdown.</strong> Review earned and missed marks, and select highlights for tips.</li>
    <li><strong>Revise and re-check.</strong> Use the model answer when you’re ready and track your scores in My progress.</li>
  </ol><p class="help-note">${isDemo ? 'Demo mode uses sample questions and rule-based scoring. Feedback is for practice.' : 'Scores come from the configured grading API.'}</p>${download}`);
}

function requestSample() {
  if (!currentDraft(current.question.id).trim()) {
    fillSample();
    return;
  }
  showDialog('Replace this draft?', `<p>The sample answer will replace the text in the editor.</p>
    <div class="dialog-actions"><form method="dialog"><button class="button button-secondary">Cancel</button></form><button class="button button-primary" type="button" data-action="confirm-sample">Use sample answer</button></div>`);
}

function updateQuestionResults() {
  view.querySelectorAll('[data-action="filter"]').forEach((button) => {
    button.setAttribute('aria-pressed', String(selectedSubject === button.dataset.subject));
  });
  view.querySelector('#question-results').innerHTML = questionResults(questions, selectedSubject, search);
}

function toggleAnnotation(button) {
  const open = button.getAttribute('aria-pressed') === 'true';
  document.querySelectorAll('.highlight[aria-pressed="true"]').forEach((item) => item.setAttribute('aria-pressed', 'false'));
  button.setAttribute('aria-pressed', String(!open));
}

const actions = {
  help,
  model: toggleModel,
  sample: requestSample,
  'confirm-sample': () => {
    dialog.close();
    fillSample();
  },
  rewrite: () => {
    const answer = document.querySelector('#answer');
    answer.focus();
    answer.selectionStart = answer.selectionEnd = answer.value.length;
  },
  annotation: toggleAnnotation,
  filter: (button) => {
    selectedSubject = button.dataset.subject;
    updateQuestionResults();
  },
  'reset-filters': () => {
    selectedSubject = 'All subjects';
    search = '';
    const searchBox = document.querySelector('#question-search');
    searchBox.value = '';
    updateQuestionResults();
    searchBox.focus();
  },
  retry: loadQuestions,
};

document.addEventListener('click', (event) => {
  if (event.target.closest('.skip-link')) {
    event.preventDefault();
    main.focus();
    return;
  }
  const button = event.target.closest('[data-action]');
  if (button && Object.hasOwn(actions, button.dataset.action)) {
    actions[button.dataset.action](button);
  } else if (!event.target.closest('.marked-text')) {
    document.querySelectorAll('.highlight[aria-pressed="true"]').forEach((item) => item.setAttribute('aria-pressed', 'false'));
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && event.target.matches('.highlight')) {
    event.target.setAttribute('aria-pressed', 'false');
    event.target.blur();
  }
});

view.addEventListener('input', (event) => {
  if (event.target.id === 'answer') updateDraft(event.target.value);
  if (event.target.id === 'question-search') {
    search = event.target.value;
    updateQuestionResults();
  }
});

view.addEventListener('submit', (event) => {
  if (event.target.id !== 'answer-form') return;
  event.preventDefault();
  void submitAnswer(event.target);
});

window.addEventListener('hashchange', () => renderRoute(true));
void loadQuestions();
