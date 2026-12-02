import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, Layers3, Search } from "lucide-react";
import ModelCard from "../components/ModelCard";
import { getModels, getTasks, type ModelInfo, type TaskInfo } from "../services/api";
import { BACKEND_CHANGE_EVENT } from "../utils/backendConfig";

export default function Models() {
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [tasks, setTasks] = useState<TaskInfo[]>([]);
  const [search, setSearch] = useState("");
  const [taskFilter, setTaskFilter] = useState("all");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [modelsRes, tasksRes] = await Promise.all([getModels(), getTasks()]);
      setModels(modelsRes.models);
      setTasks(tasksRes.tasks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load model catalogue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
    const handleBackendChange = () => {
      void loadCatalog();
    };
    window.addEventListener(BACKEND_CHANGE_EVENT, handleBackendChange);
    return () => {
      window.removeEventListener(BACKEND_CHANGE_EVENT, handleBackendChange);
    };
  }, [loadCatalog]);

  const taskLabels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of tasks) map[t.id] = t.name;
    return map;
  }, [tasks]);

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return models.filter((model) => {
      if (availableOnly && !model.available) return false;
      if (taskFilter !== "all" && !model.tasks.includes(taskFilter)) return false;
      if (!q) return true;
      return (
        model.name.toLowerCase().includes(q) ||
        model.id.toLowerCase().includes(q) ||
        model.description.toLowerCase().includes(q) ||
        model.language.toLowerCase().includes(q) ||
        model.architecture.toLowerCase().includes(q)
      );
    });
  }, [models, search, taskFilter, availableOnly]);

  return (
    <div className="page">
      <div className="page-title">
        <div>
          <div className="eyebrow">
            <Layers3 size={15} /> HUGGING FACE CATALOGUE
          </div>
          <h1>Model Explorer</h1>
          <p>
            Browse verified pretrained Arabic NLP models, architectures, licenses, and availability.
          </p>
        </div>
      </div>

      <div className="catalog-controls panel">
        <div className="search-input-wrap">
          <Search size={16} />
          <input
            type="search"
            aria-label="Search models"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by model name, Hugging Face ID, language, or architecture..."
          />
        </div>

        <div className="filter-row">
          <div className="filter-pills" role="group" aria-label="Filter models by task">
            <button
              type="button"
              className={`filter-pill ${taskFilter === "all" ? "active" : ""}`}
              onClick={() => setTaskFilter("all")}
            >
              All tasks
            </button>
            {tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                className={`filter-pill ${taskFilter === task.id ? "active" : ""}`}
                onClick={() => setTaskFilter(task.id)}
              >
                {task.name}
              </button>
            ))}
          </div>

          <label className="available-toggle">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
            />
            <span>Available only</span>
          </label>
        </div>
      </div>

      {error && (
        <div className="notice error-notice" role="alert" style={{ marginBottom: 16 }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <p className="muted-caption">Loading model catalogue...</p>
      ) : filteredModels.length === 0 ? (
        <div className="panel empty-output compact">
          <h3>No matching models</h3>
          <p>Try clearing your search term or selecting another NLP task filter.</p>
        </div>
      ) : (
        <div className="models-list">
          {filteredModels.map((model) => (
            <ModelCard key={model.id} model={model} taskLabels={taskLabels} />
          ))}
        </div>
      )}
    </div>
  );
}
