# Public Deployment Guide (GitHub + Vercel + Google Colab)

This guide explains how to deploy **AraBERT Playground** to a single public HTTPS URL on **Vercel** so your university professor can test it from any computer or network, while keeping the free `transformers` backend running on **Google Colab**.

---

## 1. Verify No Secrets Are Exposed

Before pushing to GitHub:
- Confirm no `.env` file exists inside `frontend/` or `backend/` in Git tracking:
  ```powershell
  git status
  ```
- Confirm `.gitignore` excludes `.env`, `.env.local`, `.env.*.local`, `.vercel/`, `dist/`, `node_modules/`, and `.venv/`.
- The frontend contains **no API keys, tokens, or credentials** — it only talks to your FastAPI backend URL.

---

## 2. Push the Project to GitHub

From `arabert-playground/`:
```powershell
git init
git add .
git commit -m "Prepare AraBERT Playground for Vercel and Colab deployment"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

---

## 3. Deploy the Frontend on Vercel

1. Sign in to https://vercel.com with your GitHub account.
2. Click **Add New → Project** and import your GitHub repository.
3. Configure the **Project Settings**:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend` *(important: click Edit and select `frontend`)*
   - **Build Command**: `npm run build` *(runs `tsc -b && vite build`)*
   - **Output Directory**: `dist`
4. Under **Environment Variables**, add:
   - **Name**: `VITE_API_URL`
   - **Value**: your current Colab tunnel URL (e.g. `https://example-tunnel.trycloudflare.com`, **no trailing slash**), or leave blank and supply it at runtime via the UI or `?backend=`.
5. Click **Deploy**.
6. Once deployed, Vercel gives you a public URL such as `https://arabert-playground.vercel.app`.
   - `frontend/vercel.json` is already included so direct navigation and browser refreshes on `/playground`, `/models`, and `/about` rewrite cleanly to `/index.html`.

---

## 4. Start the Google Colab Backend & Connect Without Rebuilding

Because free Colab `trycloudflare.com` tunnel URLs change whenever a Colab session restarts, AraBERT Playground supports **runtime backend URL configuration with zero Vercel rebuilds**:

1. Open [arabert_colab_backend.ipynb](colab/arabert_colab_backend.ipynb) in Google Colab (T4 GPU recommended).
2. Run **Step 1 → Step 2 → Step 3**.
   - Step 3 launches FastAPI with `ALLOW_ALL_ORIGINS=true` (and FastAPI also enables `CORS_ORIGIN_REGEX=https://.*\.vercel\.app`).
   - Copy the printed `https://....trycloudflare.com` URL.
3. Share or connect using **any** of these zero-rebuild options:
   - **Option A — One-Click Shareable Link for Your Professor (Recommended):**
     Append `?backend=https://your-tunnel.trycloudflare.com` to your Vercel URL:
     ```text
     https://arabert-playground.vercel.app/playground?backend=https://your-tunnel.trycloudflare.com
     ```
     Opening that link automatically saves the backend URL in the visitor's browser and connects immediately.
   - **Option B — In-App `Backend URL` Switcher:**
     Click **Backend URL** next to the status badge at the top of the page, paste the new Colab URL, click **Connect**, and optionally click **Copy shareable link**.
   - **Option C — Vercel Environment Variable:**
     Update `VITE_API_URL` in Vercel **Project Settings → Environment Variables** and trigger a redeploy if you want the new URL baked in as the default for visitors without `?backend=`.

---

## 5. Presentation Readiness Checklist (Testing from Another Computer & Network)

Run through every item below **10–15 minutes before** sharing the link or presenting to your professor:

- [ ] **Colab Runtime Active**: Colab Step 3 is running without errors, `/api/health` prints `healthy`, and `aubmindlab/bert-base-arabertv2` is preloaded.
- [ ] **External Network Test**: Open the shareable URL (`https://<your-app>.vercel.app/playground?backend=https://<tunnel>.trycloudflare.com`) on a **different device or mobile network** (not localhost / not your own Wi-Fi if possible).
- [ ] **Connection Indicator Green**: Top-right status badge displays **`Backend connected (CUDA)`** (or `(CPU)`).
- [ ] **SPA Deep Links**: Refresh the browser directly on `/playground`, `/models`, and `/about` to verify Vercel returns the app (no 404).
- [ ] **AraBERT Fill-Mask Check**: Run `"عاصم +ة لبنان هي [MASK] ."` with `aubmindlab/bert-base-arabertv2` and confirm `"بيروت"` appears as the top prediction.
- [ ] **Additional Tasks Check**: Test at least one Sentiment Analysis (`PRAli22/AraBert-Arabic-Sentiment-Analysis`) and one NER (`MostafaAhmed98/AraBert-Arabic-NER-CoNLLpp`) request so those checkpoints are already warm in Colab's cache before the demo.
- [ ] **Offline Graceful Handling**: Verify that if the Colab tunnel stops, the UI displays the friendly *"Colab / API backend is currently offline"* banner instead of crashing.
- [ ] **Backup Plan**: Keep the Colab tab open during the presentation so if the tunnel drops, you can re-run **Step 3** in 15 seconds and send/open the updated `?backend=` link.
