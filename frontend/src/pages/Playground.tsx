import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  Cpu,
  ExternalLink,
  FlaskConical,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  getModels,
  getTasks,
  runPlayground,
  type ModelInfo,
  type NerEntity,
  type PlaygroundRunResponse,
  type TaskInfo,
} from "../services/api";
import { recordActivity } from "../utils/activity";
import { BACKEND_CHANGE_EVENT } from "../utils/backendConfig";

const sentimentArabicLabels: Record<string, string> = {
  positive: "إيجابي",
  negative: "سلبي",
  neutral: "محايد",
  pos: "إيجابي",
  neg: "سلبي",
  neu: "محايد",
};

function labelTone(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes("pos")) return "positive";
  if (lower.includes("neg")) return "negative";
  return "neutral";
}

function summarizeResponse(res: PlaygroundRunResponse): string {
  const { task, result } = res;
  if (task === "sentiment-analysis" || task === "text-classification") {
    const scorePct = result.top_score !== undefined ? `${(result.top_score * 100).toFixed(1)}%` : "";
    return `${result.top_label ?? "Unknown"} ${scorePct}`.trim();
  }
  if (task === "ner") {
    return `${result.entities?.length ?? 0} entities detected`;
  }
  if (task === "fill-mask") {
    const top = result.predictions?.[0];
    return top ? `Top token: ${top.token_str} (${(top.score * 100).toFixed(1)}%)` : "No mask predictions";
  }
  if (task === "question-answering") {
    return result.answer ? `Answer: ${result.answer}` : "No answer found";
  }
  if (task === "translation") {
    return result.translation_text ?? "Translation completed";
  }
  return "Inference completed";
}

function renderHighlightedNer(text: string, entities: NerEntity[]) {
  const withOffsets = entities
    .filter(
      (e): e is NerEntity & { start: number; end: number } =>
        typeof e.start === "number" &&
        typeof e.end === "number" &&
        e.start >= 0 &&
        e.end > e.start &&
        e.end <= text.length
    )
    .sort((a, b) => a.start - b.start);

  if (withOffsets.length === 0) {
    return <p className="ner-plain-text" dir="rtl" lang="ar">{text}</p>;
  }

  const segments: React.ReactNode[] = [];
  let cursor = 0;

  withOffsets.forEach((ent, index) => {
    if (ent.start < cursor) return;
    if (ent.start > cursor) {
      segments.push(<span key={`txt-${index}`}>{text.slice(cursor, ent.start)}</span>);
    }
    segments.push(
      <mark key={`ent-${index}`} className={`ner-highlight ner-${ent.entity.toLowerCase()}`}>
        {text.slice(ent.start, ent.end)}
        <span className="ner-inline-tag">{ent.entity}</span>
      </mark>
    );
    cursor = ent.end;
  });

  if (cursor < text.length) {
    segments.push(<span key="txt-tail">{text.slice(cursor)}</span>);
  }

  return (
    <div className="ner-highlighted-box" dir="rtl" lang="ar">
      {segments}
    </div>
  );
}

export default function Playground() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskInfo[]>([]);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");

  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    searchParams.get("task") || "fill-mask"
  );
  const [selectedModelId, setSelectedModelId] = useState<string>(
    searchParams.get("model") || "aubmindlab/bert-base-arabertv2"
  );
  const [text, setText] = useState("عاصم +ة لبنان هي [MASK] .");
  const [question, setQuestion] = useState("أين تقع مدينة القاهرة؟");

  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [output, setOutput] = useState<PlaygroundRunResponse | null>(null);

  const loadInitial = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError("");
    try {
      const [taskData, modelData] = await Promise.all([
        getTasks(),
        getModels(),
      ]);

      setTasks(taskData.tasks);
      setModels(modelData.models);

      const paramTask = searchParams.get("task");
      const paramModel = searchParams.get("model");
      const initialTask =
        taskData.tasks.find((t) => t.id === paramTask) ??
        taskData.tasks.find((t) => t.id === "fill-mask") ??
        taskData.tasks[0];

      if (initialTask) {
        setSelectedTaskId(initialTask.id);
        const compatible = modelData.models.filter(
          (m) => m.tasks.includes(initialTask.id) && m.available
        );
        const initialModel =
          compatible.find((m) => m.id === paramModel) ?? compatible[0];
        if (initialModel) {
          setSelectedModelId(initialModel.id);
          if (initialModel.id === "aubmindlab/bert-base-arabertv2") {
            setText("عاصم +ة لبنان هي [MASK] .");
          } else if (initialModel.id === "Helsinki-NLP/opus-mt-en-ar") {
            setText("Artificial intelligence helps advance Arabic language processing.");
          } else {
            setText(initialTask.example_text);
          }
        } else {
          setText(initialTask.example_text);
        }
        if (initialTask.example_question) {
          setQuestion(initialTask.example_question);
        }
      }
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : "Failed to load Playground configuration from backend."
      );
    } finally {
      setCatalogLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    void loadInitial();
    const handleBackendChange = () => {
      void loadInitial();
    };
    window.addEventListener(BACKEND_CHANGE_EVENT, handleBackendChange);
    return () => {
      window.removeEventListener(BACKEND_CHANGE_EVENT, handleBackendChange);
    };
  }, [loadInitial]);

  const currentTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  const compatibleModels = useMemo(
    () => models.filter((m) => m.tasks.includes(selectedTaskId)),
    [models, selectedTaskId]
  );

  const currentModel = useMemo(
    () => compatibleModels.find((m) => m.id === selectedModelId) ?? compatibleModels[0] ?? null,
    [compatibleModels, selectedModelId]
  );

  const isEnglishInput = currentModel?.id === "Helsinki-NLP/opus-mt-en-ar";
  const isArabicTranslationOutput = currentModel?.id === "Helsinki-NLP/opus-mt-en-ar";

  function handleTaskChange(nextTaskId: string) {
    setSelectedTaskId(nextTaskId);
    setError("");
    setOutput(null);

    const nextTask = tasks.find((t) => t.id === nextTaskId);
    const nextCompatible = models.filter((m) => m.tasks.includes(nextTaskId));
    const preferredModel = nextCompatible.find((m) => m.available) ?? nextCompatible[0];

    if (preferredModel) {
      setSelectedModelId(preferredModel.id);
      setSearchParams({ task: nextTaskId, model: preferredModel.id });
    } else {
      setSearchParams({ task: nextTaskId });
    }

    if (nextTask) {
      if (preferredModel?.id === "aubmindlab/bert-base-arabertv2") {
        setText("عاصم +ة لبنان هي [MASK] .");
      } else if (preferredModel?.id === "Helsinki-NLP/opus-mt-en-ar") {
        setText("Artificial intelligence helps advance Arabic language processing.");
      } else {
        setText(nextTask.example_text);
      }
      if (nextTask.example_question) {
        setQuestion(nextTask.example_question);
      }
    }
  }

  function handleModelChange(nextModelId: string) {
    setSelectedModelId(nextModelId);
    setError("");
    setOutput(null);
    setSearchParams({ task: selectedTaskId, model: nextModelId });

    if (nextModelId === "aubmindlab/bert-base-arabertv2") {
      setText("عاصم +ة لبنان هي [MASK] .");
    } else if (nextModelId === "aubmindlab/bert-base-arabertv02" || nextModelId === "aubmindlab/bert-base-arabertv02-twitter") {
      setText("عاصمة لبنان هي [MASK] .");
    } else if (nextModelId === "Helsinki-NLP/opus-mt-en-ar") {
      setText("Artificial intelligence helps advance Arabic language processing.");
    } else if (nextModelId === "Helsinki-NLP/opus-mt-ar-en") {
      setText("يساعد الذكاء الاصطناعي في تطوير أدوات متقدمة لمعالجة اللغة العربية.");
    }
  }

  function handleLoadExample() {
    setError("");
    setOutput(null);
    if (!currentTask) return;
    if (currentModel?.id === "aubmindlab/bert-base-arabertv2") {
      setText("عاصم +ة لبنان هي [MASK] .");
    } else if (currentModel?.id === "Helsinki-NLP/opus-mt-en-ar") {
      setText("Artificial intelligence helps advance Arabic language processing.");
    } else {
      setText(currentTask.example_text);
    }
    if (currentTask.example_question) {
      setQuestion(currentTask.example_question);
    }
  }

  function handleReset() {
    setText("");
    if (currentTask?.requires_question) setQuestion("");
    setError("");
    setOutput(null);
  }

  async function handleRun() {
    if (running) return;
    setError("");

    if (!currentTask || !currentTask.available) {
      setError("Selected task is currently unavailable.");
      return;
    }
    if (!currentModel || !currentModel.available) {
      setError("Selected model does not have an active hosted inference provider.");
      return;
    }
    if (!text.trim()) {
      setError("Please enter text before running inference.");
      return;
    }
    if (currentTask.requires_mask && !text.includes("[MASK]")) {
      setError("Masked Language Modeling requires a [MASK] token inside your sentence.");
      return;
    }
    if (currentTask.requires_question && !question.trim()) {
      setError("Please enter a question for Question Answering.");
      return;
    }

    setRunning(true);
    try {
      const response = await runPlayground({
        task: currentTask.id,
        model: currentModel.id,
        text,
        question: currentTask.requires_question ? question : undefined,
      });
      setOutput(response);
      recordActivity({
        task: currentTask.name,
        model: currentModel.id,
        textPreview: text.trim().slice(0, 72),
        summary: summarizeResponse(response),
      });
    } catch (err) {
      setOutput(null);
      setError(err instanceof Error ? err.message : "Inference failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="page">
      <div className="page-title">
        <div>
          <div className="eyebrow">
            <FlaskConical size={15} /> TRANSFORMERS WORKSPACE
          </div>
          <h1>NLP Playground</h1>
          <p>
            Select an Arabic NLP task and a pretrained AraBERT or Hugging Face model to run free inference on our Python backend.
          </p>
        </div>
      </div>

      {catalogError && (
        <div className="notice error-notice" role="alert" style={{ marginBottom: 18 }}>
          <AlertCircle size={16} />
          <span>{catalogError}</span>
        </div>
      )}

      <div className="playground-layout">
        <section className="panel input-panel">
          <div className="panel-heading">
            <div>
              <h2>Experiment configuration</h2>
              <p>Choose an NLP task, compatible model, and Arabic input text.</p>
            </div>
            <span className="panel-number">01</span>
          </div>

          <label className="field-label" htmlFor="task-select">
            NLP TASK
          </label>
          <select
            id="task-select"
            value={selectedTaskId}
            disabled={catalogLoading || tasks.length === 0}
            onChange={(e) => handleTaskChange(e.target.value)}
          >
            {tasks.map((task) => (
              <option key={task.id} value={task.id} disabled={!task.available}>
                {task.name} {!task.available ? "(Unavailable)" : ""}
              </option>
            ))}
          </select>

          <label className="field-label" htmlFor="model-select">
            PRETRAINED MODEL
          </label>
          <select
            id="model-select"
            value={currentModel?.id ?? ""}
            disabled={catalogLoading || compatibleModels.length === 0}
            onChange={(e) => handleModelChange(e.target.value)}
          >
            {compatibleModels.map((model) => (
              <option key={model.id} value={model.id} disabled={!model.available}>
                {model.name} ({model.id}){!model.available ? " — Unavailable" : ""}
              </option>
            ))}
          </select>

          {currentModel && (
            <div className="selected-model-card">
              <div className="selected-model-top">
                <div className="model-info-title">
                  <Cpu size={14} />
                  <strong>{currentModel.name}</strong>
                </div>
                <span className="provider-pill">{currentModel.provider}</span>
              </div>
              <p>{currentModel.description}</p>
              {currentModel.usage_note && (
                <div className="usage-note">
                  <BookOpen size={13} />
                  <span>{currentModel.usage_note}</span>
                </div>
              )}
              <div className="selected-model-links">
                <code>{currentModel.id}</code>
                <a href={currentModel.source_url} target="_blank" rel="noopener noreferrer">
                  Model card <ExternalLink size={12} />
                </a>
              </div>
            </div>
          )}

          {currentTask?.requires_question && (
            <div className="qa-question-field">
              <label className="field-label" htmlFor="qa-question">
                QUESTION (ARABIC)
              </label>
              <input
                id="qa-question"
                type="text"
                dir="rtl"
                lang="ar"
                maxLength={500}
                value={question}
                onChange={(e) => {
                  setQuestion(e.target.value);
                  if (error) setError("");
                }}
                placeholder="أدخل السؤال هنا..."
              />
            </div>
          )}

          <div className="field-header">
            <label className="field-label" htmlFor="arabic-input">
              {currentTask?.requires_question ? "CONTEXT PASSAGE" : "INPUT TEXT"}
            </label>
            <span className="character-count">{text.length} / 4000 characters</span>
          </div>

          <textarea
            id="arabic-input"
            dir={isEnglishInput ? "ltr" : "rtl"}
            lang={isEnglishInput ? "en" : "ar"}
            maxLength={4000}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError("");
            }}
            placeholder={
              isEnglishInput
                ? "Enter English text to translate to Arabic..."
                : "أدخل النص العربي هنا..."
            }
          />

          <div className="input-footer">
            <div className="input-actions-left">
              <button type="button" className="example-chip" onClick={handleLoadExample}>
                Load example
              </button>
              {currentTask?.requires_mask && (
                <button
                  type="button"
                  className="example-chip"
                  onClick={() => setText((prev) => (prev.includes("[MASK]") ? prev : `${prev} [MASK]`.trim()))}
                >
                  Insert [MASK]
                </button>
              )}
            </div>
            <button type="button" className="reset-button" onClick={handleReset}>
              <RotateCcw size={14} /> Clear
            </button>
          </div>

          <button
            type="button"
            className="primary-button run-button"
            disabled={running || catalogLoading || !currentModel?.available}
            onClick={() => {
              void handleRun();
            }}
          >
            {running ? (
              <>
                <Loader2 size={17} className="spin" /> Running Inference...
              </>
            ) : (
              <>
                <Sparkles size={17} /> Run {currentTask?.name ?? "Inference"}
              </>
            )}
          </button>

          {error && (
            <div className="notice error-notice" role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}
        </section>

        <section className="panel output-panel">
          <div className="panel-heading">
            <div>
              <h2>Inference output</h2>
              <p>Real predictions returned from the Hugging Face Transformers backend.</p>
            </div>
            <span className="panel-number">02</span>
          </div>

          {running ? (
            <div className="empty-output">
              <div className="empty-icon">
                <Loader2 size={28} className="spin" />
              </div>
              <h3>Running model inference</h3>
              <p>Running {currentModel?.id} on the Python Transformers backend (first request downloads weights)...</p>
            </div>
          ) : !output ? (
            <div className="empty-output">
              <div className="empty-icon">
                <Sparkles size={28} />
              </div>
              <h3>Ready for inference</h3>
              <p>
                Configure your task and model on the left, enter Arabic text, and click Run to view
                real predictions.
              </p>
              {currentTask && (
                <span className="output-task">Selected task: {currentTask.name}</span>
              )}
            </div>
          ) : (
            <div className="output-content">
              <div className="output-meta-bar">
                <span>
                  <strong>Task:</strong> {currentTask?.name ?? output.task}
                </span>
                <span>
                  <strong>Model:</strong> <code>{output.model}</code>
                </span>
                <span>
                  <strong>Provider:</strong> {output.provider}
                </span>
              </div>

              {(output.task === "sentiment-analysis" || output.task === "text-classification") &&
                output.result.items && (
                  <div className="prediction-results">
                    <div className="prediction-summary">
                      <div className="prediction-card">
                        <span className="meta-label">TOP PREDICTION</span>
                        <div className="prediction-value-row">
                          <strong
                            className={`sentiment-pill ${
                              output.task === "sentiment-analysis"
                                ? labelTone(output.result.top_label ?? "")
                                : "neutral"
                            }`}
                          >
                            {output.result.top_label}
                          </strong>
                          {output.task === "sentiment-analysis" &&
                            sentimentArabicLabels[(output.result.top_label ?? "").toLowerCase()] && (
                              <span className="prediction-ar" dir="rtl" lang="ar">
                                {sentimentArabicLabels[(output.result.top_label ?? "").toLowerCase()]}
                              </span>
                            )}
                        </div>
                      </div>
                      <div className="prediction-card">
                        <span className="meta-label">CONFIDENCE SCORE</span>
                        <div className="confidence-value">
                          {((output.result.top_score ?? 0) * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    <div className="probabilities-block">
                      <span className="meta-label">CLASS SCORES</span>
                      <div className="probability-list">
                        {output.result.items.slice(0, 6).map((item) => {
                          const pct = Math.max(0, Math.min(100, item.score * 100));
                          const tone =
                            output.task === "sentiment-analysis" ? labelTone(item.label) : "neutral";
                          return (
                            <div key={item.label} className="prob-row">
                              <div className="prob-header">
                                <span className="prob-label">{item.label}</span>
                                <span className="prob-value">{pct.toFixed(1)}%</span>
                              </div>
                              <div className="prob-track">
                                <div
                                  className={`prob-fill ${tone}`}
                                  style={{ width: `${pct.toFixed(1)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

              {output.task === "ner" && (
                <div className="prediction-results">
                  <div className="probabilities-block">
                    <span className="meta-label">HIGHLIGHTED TEXT</span>
                    {renderHighlightedNer(text, output.result.entities ?? [])}
                  </div>
                  <div className="probabilities-block">
                    <span className="meta-label">
                      DETECTED ENTITIES ({output.result.entities?.length ?? 0})
                    </span>
                    {output.result.entities && output.result.entities.length > 0 ? (
                      <div className="entity-list">
                        {output.result.entities.map((ent, idx) => (
                          <div key={`${ent.word}-${idx}`} className="entity-item">
                            <span className={`entity-badge ner-${ent.entity.toLowerCase()}`}>
                              {ent.entity}
                            </span>
                            <span className="entity-word" dir="rtl" lang="ar">
                              {ent.word}
                            </span>
                            <span className="entity-score">{(ent.score * 100).toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="muted-caption">No named entities were detected in this text.</p>
                    )}
                  </div>
                </div>
              )}

              {output.task === "fill-mask" && (
                <div className="probabilities-block">
                  <span className="meta-label">PREDICTED [MASK] TOKENS</span>
                  <div className="probability-list">
                    {(output.result.predictions ?? []).map((pred, idx) => {
                      const pct = Math.max(0, Math.min(100, pred.score * 100));
                      return (
                        <div key={`${pred.token_str}-${idx}`} className="mask-result-item">
                          <div className="prob-header">
                            <span className="prob-label" dir="rtl" lang="ar">
                              <strong>{pred.token_str}</strong>
                            </span>
                            <span className="prob-value">{pct.toFixed(1)}%</span>
                          </div>
                          <div className="prob-track">
                            <div className="prob-fill positive" style={{ width: `${pct.toFixed(1)}%` }} />
                          </div>
                          <div className="mask-sequence" dir="rtl" lang="ar">
                            {pred.sequence}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {output.task === "question-answering" && (
                <div className="prediction-results">
                  <div className="prediction-card">
                    <span className="meta-label">EXTRACTED ANSWER</span>
                    <div className="qa-answer-text" dir="rtl" lang="ar">
                      {output.result.answer || "No answer extracted."}
                    </div>
                  </div>
                  <div className="prediction-card">
                    <span className="meta-label">CONFIDENCE SCORE</span>
                    <div className="confidence-value">
                      {((output.result.score ?? 0) * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
              )}

              {output.task === "translation" && (
                <div className="prediction-card">
                  <span className="meta-label">TRANSLATED OUTPUT</span>
                  <div
                    className="translation-output"
                    dir={isArabicTranslationOutput ? "rtl" : "ltr"}
                    lang={isArabicTranslationOutput ? "ar" : "en"}
                  >
                    {output.result.translation_text}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
