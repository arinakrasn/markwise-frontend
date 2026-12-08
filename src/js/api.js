const apiBase = window.MARKWISE_CONFIG?.apiBaseUrl?.trim().replace(/\/$/, '') || '';
export const isDemo = !apiBase;

async function request(path, body) {
  const response = await fetch(`${apiBase}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}

export async function listQuestions() {
  if (isDemo) {
    const { publicQuestions } = await import('./questions.js');
    return publicQuestions;
  }
  const { questions } = await request('/questions');
  if (!Array.isArray(questions)) throw new Error('Invalid question list');
  return questions;
}

export async function gradeAnswer(questionId, answer) {
  if (isDemo) {
    const { gradeDemoAnswer } = await import('./demo-grader.js');
    return gradeDemoAnswer(questionId, answer);
  }
  const result = await request('/grade', { questionId, answer });
  if (!Number.isFinite(result.score) || !Number.isFinite(result.maxMarks)
    || !Array.isArray(result.points) || !Array.isArray(result.annotations)) {
    throw new Error('Invalid grade response');
  }
  return result;
}

export async function getModelAnswer(questionId) {
  if (isDemo) {
    const { demoQuestions } = await import('./questions.js');
    return demoQuestions.find((question) => question.id === questionId).model;
  }
  const { answer } = await request(`/questions/${encodeURIComponent(questionId)}/model-answer`);
  if (typeof answer !== 'string') throw new Error('Invalid model answer');
  return answer;
}
