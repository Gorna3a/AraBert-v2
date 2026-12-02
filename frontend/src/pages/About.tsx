import { Brain, Code2, Cpu, Languages, Server, ShieldCheck } from "lucide-react";

export default function About() {
  return (
    <div className="page">
      <div className="page-title">
        <div>
          <div className="eyebrow">PROJECT INFORMATION</div>
          <h1>About AraBERT Playground</h1>
          <p>A lightweight platform for exploring pretrained Arabic NLP models via free Transformers inference.</p>
        </div>
      </div>

      <div className="panel about-panel">
        <div className="about-logo">
          <Brain size={40} />
        </div>

        <h2>Interactive Arabic NLP powered by pretrained Hugging Face models.</h2>
        <p>
          <strong>AraBERT Playground</strong> provides a unified interface for testing Arabic Natural
          Language Processing pipelines using ready-made Hugging Face checkpoints without training models
          from scratch. Inference runs directly on a free Python FastAPI +{" "}
          <strong>Hugging Face Transformers</strong> backend (runnable locally or on Google Colab).
        </p>

        <h3>About AraBERT</h3>
        <p>
          <strong>AraBERT</strong> (developed by AUB Mind Lab, not by this project) is a family of
          Arabic BERT-Base and BERT-Large encoder models pretrained on large Arabic corpora. Because
          base encoders like <code>aubmindlab/bert-base-arabertv2</code> and{" "}
          <code>aubmindlab/bert-base-arabertv02</code> are pretrained for Masked Language Modeling (
          <code>fill-mask</code>), downstream tasks such as Sentiment Analysis, Named Entity
          Recognition, Question Answering, Dialect Classification, and Translation use dedicated
          pretrained or fine-tuned Hugging Face checkpoints (including CAMeL-Lab, mDeBERTa, XLM-R,
          and OPUS-MT models).
        </p>

        <h3>Supported Tasks</h3>
        <ul className="about-list">
          <li><strong>Masked Language Modeling</strong> — Predict <code>[MASK]</code> tokens using AraBERT v2 and v0.2.</li>
          <li><strong>Sentiment Analysis</strong> — Classify Arabic text as positive, negative, or neutral.</li>
          <li><strong>Named Entity Recognition</strong> — Detect persons, locations, organizations, and entities.</li>
          <li><strong>Question Answering</strong> — Extract Arabic answers from a context passage.</li>
          <li><strong>Text Classification</strong> — Identify 26 Arabic dialects or detect text language.</li>
          <li><strong>Translation</strong> — Translate between Arabic and English.</li>
        </ul>

        <div className="about-features">
          <div><Brain /> Pretrained Hugging Face models</div>
          <div><Languages /> Arabic RTL-first workspace</div>
          <div><Server /> FastAPI + Transformers backend</div>
          <div><Code2 /> React + TypeScript + Vite UI</div>
          <div><Cpu /> Free Google Colab or CPU support</div>
          <div><ShieldCheck /> Zero paid inference APIs</div>
        </div>
      </div>
    </div>
  );
}
