# AraBERT Playground

An interactive Arabic Natural Language Processing (NLP) experimentation platform built with React, TypeScript, Vite, FastAPI, and Hugging Face `transformers` — running completely free with **zero paid inference APIs**.

You can run the Python `transformers` backend either on **Google Colab's free GPU/CPU runtime** (recommended for speed and limited local hardware) or directly on your local machine.

---

## Project Architecture

```text
React + TypeScript Frontend (Vite, local port 5173)
        │
        ▼  VITE_API_URL (local http://127.0.0.1:8000 or Colab trycloudflare.com URL)
FastAPI Backend (Uvicorn, port 8000)
        │  - Validates task/model compatibility & Arabic payloads (Pydantic)
        │  - Caches up to MAX_CACHED_MODELS in memory (LRU)
        ▼
Hugging Face Transformers + PyTorch (CPU or Colab T4 GPU)
        │
        ▼
Pretrained AraBERT & Arabic Checkpoints (downloaded once & reused)
```

### Supported Tasks & Models
- **Masked Language Modeling (`fill-mask`)**: `aubmindlab/bert-base-arabertv2` *(Primary featured model; Farasa pre-segmented)*, `aubmindlab/bert-base-arabertv02`, `aubmindlab/bert-base-arabertv02-twitter`
- **Sentiment Analysis (`sentiment-analysis`)**: `PRAli22/AraBert-Arabic-Sentiment-Analysis`, `CAMeL-Lab/bert-base-arabic-camelbert-mix-sentiment`, `CAMeL-Lab/bert-base-arabic-camelbert-da-sentiment`
- **Named Entity Recognition (`ner`)**: `MostafaAhmed98/AraBert-Arabic-NER-CoNLLpp`, `CAMeL-Lab/bert-base-arabic-camelbert-mix-ner`, `CAMeL-Lab/bert-base-arabic-camelbert-msa-ner`
- **Question Answering (`question-answering`)**: `Khaaaleed5/arabert-qa`, `timpal0l/mdeberta-v3-base-squad2`, `deepset/xlm-roberta-large-squad2`
- **Text Classification (`text-classification`)**: `CAMeL-Lab/bert-base-arabic-camelbert-mix-did-madar-corpus26`, `papluca/xlm-roberta-base-language-detection`
- **Translation (`translation`)**: `Helsinki-NLP/opus-mt-ar-en`, `Helsinki-NLP/opus-mt-en-ar`

---

## 1. How to Start the React Application

From `arabert-playground/frontend`:
```powershell
npm install
npm run dev
```
*(On Windows PowerShell if `npm.ps1` is blocked by execution policy, use `npm.cmd install` and `npm.cmd run dev`.)*

Open http://127.0.0.1:5173 in your browser.

---

## 2. How to Start the Google Colab Backend

The notebook [arabert_colab_backend.ipynb](colab/arabert_colab_backend.ipynb) sets up and serves the FastAPI + Transformers backend on Colab's free runtime:

1. Upload `arabert-playground/colab/arabert_colab_backend.ipynb` to https://colab.research.google.com.
2. *(Recommended)* Select **Runtime → Change runtime type → T4 GPU**.
3. Run **Step 1** in the notebook to clone the repo (or upload a zip of `arabert-playground/backend`), install `requirements.txt`, and install `cloudflared`.
4. Run **Step 2** to download and verify `aubmindlab/bert-base-arabertv2`.
5. Run **Step 3** to launch `uvicorn` on port `8000` and start a temporary HTTPS Cloudflare Quick Tunnel (`https://....trycloudflare.com`).
6. Copy the printed `VITE_API_URL=https://....trycloudflare.com` line.

---

## 3. How to Connect the Frontend to the Backend

Create `arabert-playground/frontend/.env` from `.env.example`:
```powershell
cd arabert-playground\frontend
Copy-Item .env.example .env
```

Set `VITE_API_URL` (with **no trailing slash**):
- **Using Google Colab backend**:
  ```env
  VITE_API_URL=https://your-tunnel-id.trycloudflare.com
  ```
- **Using local Python backend**:
  ```env
  VITE_API_URL=http://127.0.0.1:8000
  ```

Restart `npm run dev` whenever you edit `frontend/.env` so Vite picks up the updated environment variable.

---

## 4. Public Deployment (GitHub + Vercel)

See [DEPLOYMENT.md](DEPLOYMENT.md) for the complete GitHub + Vercel deployment guide, zero-rebuild Colab URL sharing (`?backend=...` and the in-app **Backend URL** switcher), and the presentation readiness checklist.

---

## 5. How to Restart the Backend

### In Google Colab (after disconnect or tunnel timeout)
- Re-run **Step 3** in `arabert_colab_backend.ipynb`. It automatically stops any stale `uvicorn` and `cloudflared` processes, restarts FastAPI, and prints the new `trycloudflare.com` URL.
- If the Colab VM itself reset completely, run **Step 1 → Step 2 → Step 3** from the top, then update `VITE_API_URL` in `frontend/.env` and restart `npm run dev`.

### Locally (without Colab)
From `arabert-playground/backend`:
```powershell
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```
Optional backend configuration (`backend/.env` from `backend/.env.example`):
- `DEVICE=auto` (`auto`, `cpu`, or `cuda`)
- `PRELOAD_MODEL=aubmindlab/bert-base-arabertv2` *(optional startup preload)*
- `MAX_CACHED_MODELS=3` *(LRU cache limit to keep memory bounded)*
- `ALLOW_ALL_ORIGINS=false` *(set `true` in Colab for tunnel access)*

---

## 5. Running Tests & Production Build

### Backend Tests
From `arabert-playground/backend`:
```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Tests & Build
From `arabert-playground/frontend`:
```powershell
npm test
npm run build
```

---

## 6. Known Limitations of Free Colab Sessions
- **Session & idle timeouts**: Free Colab runtimes disconnect after periods of inactivity or maximum session limits (~4–12 hours depending on usage).
- **Dynamic tunnel URLs**: Each time `cloudflared` restarts, a new `https://*.trycloudflare.com` URL is generated, requiring an update to `VITE_API_URL` in `frontend/.env`.
- **Ephemeral storage**: Downloaded Hugging Face checkpoints are cleared when a Colab runtime recycles, so the first request after a full reset re-downloads the model.
- **Memory bounds**: Free Colab offers ~12 GB system RAM / 15 GB T4 VRAM; `MAX_CACHED_MODELS=3` automatically evicts older cached models when switching across many tasks.
- **AraBERT v2 segmentation**: `aubmindlab/bert-base-arabertv2` expects Farasa pre-segmented Arabic text (`عاصم +ة لبنان هي [MASK] .`), while `aubmindlab/bert-base-arabertv02` accepts unsegmented Arabic text directly.
