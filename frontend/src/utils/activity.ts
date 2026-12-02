export interface ActivityEntry {
  id: string;
  task: string;
  model: string;
  textPreview: string;
  summary: string;
  timestamp: string;
}

const STORAGE_KEY = "arabert_playground_recent_activity";
const MAX_ENTRIES = 5;

export function getRecentActivity(): ActivityEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordActivity(entry: Omit<ActivityEntry, "id" | "timestamp">): void {
  try {
    const current = getRecentActivity();
    const next: ActivityEntry[] = [
      {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
      },
      ...current,
    ].slice(0, MAX_ENTRIES);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors in restricted environments
  }
}
