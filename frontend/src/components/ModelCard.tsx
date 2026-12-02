import { useState } from "react";
import { ArrowUpRight, Brain, CheckCircle2, ChevronDown, ChevronUp, ExternalLink, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import type { ModelInfo } from "../services/api";

interface ModelCardProps {
  model: ModelInfo;
  taskLabels?: Record<string, string>;
}

export default function ModelCard({ model, taskLabels = {} }: ModelCardProps) {
  const [expanded, setExpanded] = useState(false);
  const taskNames = model.tasks.map((t) => taskLabels[t] ?? t);

  return (
    <article className="model-card">
      <div className="model-icon">
        <Brain size={23} />
      </div>

      <div className="model-content">
        <div className="model-title-row">
          <h3>{model.name}</h3>
          {model.featured && <span className="featured-badge">Featured</span>}
          <span className={model.available ? "available-badge" : "planned-badge"}>
            {model.available ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
            {model.available ? "Available" : "Provider Unavailable"}
          </span>
        </div>

        <div className="model-id-line">
          <code>{model.id}</code>
          <span>· {model.language}</span>
          <span>· {model.architecture}</span>
        </div>

        <p>{model.description}</p>

        <div className="model-metrics-row">
          <span>
            <strong>Tasks:</strong> {taskNames.join(", ")}
          </span>
          <span>
            <strong>Provider:</strong> {model.provider}
          </span>
          <span>
            <strong>License:</strong> {model.license ?? "See model card"}
          </span>
        </div>

        {expanded && (
          <div className="model-details-drawer">
            <div>
              <strong>Hugging Face ID:</strong> <code>{model.id}</code>
            </div>
            <div>
              <strong>Primary Task:</strong> {taskLabels[model.primary_task] ?? model.primary_task}
            </div>
            {model.usage_note && (
              <div>
                <strong>Usage Note:</strong> {model.usage_note}
              </div>
            )}
          </div>
        )}

        <div className="model-card-actions">
          {model.available && (
            <Link
              to={`/playground?task=${encodeURIComponent(model.primary_task)}&model=${encodeURIComponent(model.id)}`}
              className="text-link"
            >
              Try in Playground <ArrowUpRight size={14} />
            </Link>
          )}
          <a
            href={model.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="external-link-btn"
          >
            Hugging Face Card <ExternalLink size={13} />
          </a>
          <button
            type="button"
            className="details-toggle-btn"
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? (
              <>
                Hide details <ChevronUp size={13} />
              </>
            ) : (
              <>
                Model details <ChevronDown size={13} />
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
