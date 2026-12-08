const storageKey = 'markwise.workspace.v1';

export function loadWorkspace() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.drafts && Array.isArray(saved.attempts)) return saved;
  } catch {
    // The workspace can still run in memory when storage is unavailable.
  }
  return { drafts: {}, attempts: [], activeQuestionId: null };
}

export function saveWorkspace(workspace) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(workspace));
    return true;
  } catch {
    return false;
  }
}
