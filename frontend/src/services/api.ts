import { getBackendUrl } from "../utils/backendConfig";

export class BackendOfflineError extends Error {
  constructor(url: string) {
    super(
      `Cannot reach the AraBERT backend at ${url}. If you are running the backend on Google Colab, make sure the Colab cell is active and update the tunnel URL in the Backend Status bar.`
    );
    this.name = "BackendOfflineError";
  }
}

export interface HealthInfo {
  status: string;
  project: string;
  version: string;
  provider: string;
  device: string;
  loaded_models: string[];
  timestamp: string;
}

export interface ModelInfo {
  id: string;
  name: string;
  description: string;
  language: string;
  architecture: string;
  tasks: string[];
  primary_task: string;
  source_url: string;
  license: string | null;
  provider: string;
  available: boolean;
  featured: boolean;
  usage_note?: string | null;
}

export interface ModelListResponse {
  models: ModelInfo[];
  total: number;
  available_count: number;
  provider: string;
  device: string;
}

export interface TaskInfo {
  id: string;
  name: string;
  description: string;
  available: boolean;
  requires_question: boolean;
  requires_mask: boolean;
  compatible_models: string[];
  example_text: string;
  example_question?: string | null;
}

export interface TaskListResponse {
  tasks: TaskInfo[];
  total: number;
  available_count: number;
}

export interface PlaygroundRunRequest {
  task: string;
  model: string;
  text: string;
  question?: string;
}

export interface ClassificationItem {
  label: string;
  score: number;
}

export interface NerEntity {
  entity: string;
  word: string;
  score: number;
  start?: number | null;
  end?: number | null;
}

export interface FillMaskPrediction {
  token_str: string;
  score: number;
  sequence: string;
}

export interface PlaygroundResult {
  top_label?: string;
  top_score?: number;
  items?: ClassificationItem[];
  entities?: NerEntity[];
  predictions?: FillMaskPrediction[];
  answer?: string;
  score?: number;
  start?: number | null;
  end?: number | null;
  translation_text?: string;
}

export interface PlaygroundRunResponse {
  task: string;
  model: string;
  provider: string;
  result: PlaygroundResult;
}

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const baseUrl = getBackendUrl();
  try {
    return await fetch(`${baseUrl}${path}`, init);
  } catch {
    throw new BackendOfflineError(baseUrl);
  }
}

export async function checkBackendStatus(): Promise<{ online: boolean; info: HealthInfo | null }> {
  try {
    const response = await apiFetch("/api/health");
    if (!response.ok) return { online: false, info: null };
    const info = (await response.json()) as HealthInfo;
    return { online: info?.status === "healthy", info };
  } catch {
    return { online: false, info: null };
  }
}

export async function checkBackend(): Promise<boolean> {
  const { online } = await checkBackendStatus();
  return online;
}

export async function getApiInfo(): Promise<HealthInfo> {
  const response = await apiFetch("/api/health");
  if (!response.ok) throw new Error(`Backend health check failed (${response.status})`);
  return response.json();
}

export async function getModels(params?: {
  task?: string;
  search?: string;
  availableOnly?: boolean;
}): Promise<ModelListResponse> {
  const query = new URLSearchParams();
  if (params?.task) query.set("task", params.task);
  if (params?.search) query.set("search", params.search);
  if (params?.availableOnly) query.set("available_only", "true");
  const qs = query.toString();
  const response = await apiFetch(`/api/models${qs ? `?${qs}` : ""}`);
  if (!response.ok) throw new Error(`Failed to load model catalogue (${response.status})`);
  return response.json();
}

export async function getModelById(modelId: string): Promise<ModelInfo> {
  const response = await apiFetch(`/api/models/${modelId}`);
  if (!response.ok) throw new Error(`Model not found (${response.status})`);
  return response.json();
}

export async function getTasks(): Promise<TaskListResponse> {
  const response = await apiFetch("/api/tasks");
  if (!response.ok) throw new Error(`Failed to load NLP tasks (${response.status})`);
  return response.json();
}

export async function runPlayground(payload: PlaygroundRunRequest): Promise<PlaygroundRunResponse> {
  const response = await apiFetch("/api/playground/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let detail = `Inference failed (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data?.detail === "string" && data.detail) {
        detail = data.detail;
      }
    } catch {
      // Keep status fallback
    }
    throw new Error(detail);
  }

  return response.json();
}
