import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Brain,
  Clock,
  Cpu,
  ExternalLink,
  FileText,
  Languages,
  MessageSquareText,
  ScanSearch,
  Sparkles,
  Tag,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getModels, getTasks, type ModelInfo, type TaskInfo } from "../services/api";
import { getRecentActivity, type ActivityEntry } from "../utils/activity";
import { BACKEND_CHANGE_EVENT } from "../utils/backendConfig";

const taskIcons: Record<string, typeof Brain> = {
  "sentiment-analysis": MessageSquareText,
  "fill-mask": Brain,
  ner: ScanSearch,
  "question-answering": FileText,
  "text-classification": Tag,
  translation: Languages,
};

const taskColors: Record<string, string> = {
  "sentiment-analysis": "purple",
  "fill-mask": "green",
  ner: "blue",
  "question-answering": "orange",
  "text-classification": "purple",
  translation: "blue",
};

export default function Dashboard() {
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [tasks, setTasks] = useState<TaskInfo[]>([]);
  const [availableModelsCount, setAvailableModelsCount] = useState<number | null>(null);
  const [availableTasksCount, setAvailableTasksCount] = useState<number | null>(null);
  const [recentActivity] = useState<ActivityEntry[]>(() => getRecentActivity());

  useEffect(() => {
    let active = true;
    async function loadOverview() {
      try {
        const [modelsRes, tasksRes] = await Promise.all([getModels(), getTasks()]);
        if (!active) return;
        setModels(modelsRes.models);
        setTasks(tasksRes.tasks);
        setAvailableModelsCount(modelsRes.available_count);
        setAvailableTasksCount(tasksRes.available_count);
      } catch {
        if (active) {
          setAvailableModelsCount(null);
          setAvailableTasksCount(null);
        }
      }
    }
    void loadOverview();
    const handleBackendChange = () => {
      void loadOverview();
    };
    window.addEventListener(BACKEND_CHANGE_EVENT, handleBackendChange);
    return () => {
      active = false;
      window.removeEventListener(BACKEND_CHANGE_EVENT, handleBackendChange);
    };
  }, []);

  const featuredModels = models.filter((m) => m.featured && m.available).slice(0, 4);

  return (
    <div className="page">
      <section className="welcome-section">
        <div>
          <div className="eyebrow">
            <Sparkles size={15} /> ARABIC AI WORKSPACE
          </div>
          <h1>Explore Arabic NLP.</h1>
          <p>
            Experiment with pretrained AraBERT and specialized Arabic Transformers models across six
            interactive NLP tasks using a free local or Google Colab Python backend.
          </p>
          <div className="hero-actions">
            <Link to="/playground" className="primary-button">
              Open Playground <ArrowUpRight size={17} />
            </Link>
            <Link to="/models" className="secondary-button">
              Browse Models
            </Link>
          </div>
        </div>
        <div className="welcome-illustration">
          <div className="illustration-circle">
            <Brain size={66} strokeWidth={1.3} />
          </div>
          <span className="floating-tag">اللغة العربية</span>
          <span className="floating-tag secondary-tag">AraBERT v2</span>
        </div>
      </section>

      <section className="stats-grid">
        <Stat
          icon={<Brain size={20} />}
          color="purple"
          label="Primary model"
          value="AraBERT v2"
          detail="aubmindlab/bert-base-arabertv2"
        />
        <Stat
          icon={<Cpu size={20} />}
          color="blue"
          label="Available models"
          value={availableModelsCount !== null ? String(availableModelsCount) : "—"}
          detail="Ready Transformers models"
        />
        <Stat
          icon={<Sparkles size={20} />}
          color="green"
          label="Supported tasks"
          value={availableTasksCount !== null ? String(availableTasksCount) : "—"}
          detail="Interactive NLP pipelines"
        />
        <Stat
          icon={<Languages size={20} />}
          color="orange"
          label="Inference mode"
          value="Transformers"
          detail="Free Colab / local backend"
        />
      </section>

      <section className="section-heading">
        <div>
          <h2>Explore NLP tasks</h2>
          <p>Launch the Playground preconfigured for an Arabic NLP pipeline.</p>
        </div>
        <Link to="/playground" className="text-link">
          Open Playground <ArrowUpRight size={16} />
        </Link>
      </section>

      <section className="tools-grid">
        {tasks.map((task) => {
          const Icon = taskIcons[task.id] ?? Brain;
          const color = taskColors[task.id] ?? "purple";
          return (
            <Link
              to={`/playground?task=${encodeURIComponent(task.id)}`}
              key={task.id}
              className="tool-card"
            >
              <div className={`tool-icon ${color}`}>
                <Icon size={21} />
              </div>
              <span className="tool-category">
                {task.compatible_models.length} compatible model{task.compatible_models.length === 1 ? "" : "s"}
              </span>
              <h3>{task.name}</h3>
              <p>{task.description}</p>
              <div className="tool-open">
                Try task <ArrowUpRight size={16} />
              </div>
            </Link>
          );
        })}
      </section>

      {featuredModels.length > 0 && (
        <section className="dashboard-split">
          <div>
            <div className="section-heading">
              <div>
                <h2>Featured pretrained models</h2>
                <p>Ready for inference via Hugging Face Transformers.</p>
              </div>
              <Link to="/models" className="text-link">
                View all <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className="featured-grid">
              {featuredModels.map((model) => (
                <div key={model.id} className="featured-card">
                  <div className="featured-card-header">
                    <strong>{model.name}</strong>
                    <a
                      href={model.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${model.name} on Hugging Face`}
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                  <code>{model.id}</code>
                  <p>{model.description}</p>
                  <Link
                    to={`/playground?task=${encodeURIComponent(model.primary_task)}&model=${encodeURIComponent(model.id)}`}
                    className="text-link"
                  >
                    Run in Playground <ArrowUpRight size={14} />
                  </Link>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="section-heading">
              <div>
                <h2>Recent Playground activity</h2>
                <p>Latest inference runs from this browser session.</p>
              </div>
            </div>
            <div className="panel activity-panel">
              {recentActivity.length === 0 ? (
                <div className="activity-empty">
                  <Clock size={22} />
                  <p>No inference runs recorded in this browser yet. Try running an experiment in the Playground.</p>
                </div>
              ) : (
                <ul className="activity-list">
                  {recentActivity.map((item) => (
                    <li key={item.id} className="activity-item">
                      <div className="activity-top">
                        <strong>{item.task}</strong>
                        <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <code>{item.model}</code>
                      <p dir="rtl" lang="ar">
                        {item.textPreview}
                      </p>
                      <small>{item.summary}</small>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function Stat({
  icon,
  color,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  color: string;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <span>{label}</span>
      <h2>{value}</h2>
      <small>{detail}</small>
    </div>
  );
}
