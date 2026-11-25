# CodeFlow — Production Deployment Guide (Vercel)

> **Document Purpose**: Complete, step-by-step deployment instructions for hosting CodeFlow on Vercel with serverless API functions and Vite SPA frontend.  
> **Security Notice**: Never commit `.env.local` or hardcode API keys. All credentials must be configured securely as server-side environment variables in Vercel.

---

## 1. Architecture Overview

CodeFlow is designed for seamless deployment on Vercel:

- **Frontend**: Single Page Application (SPA) built with React 19, TypeScript, and Monaco Editor, compiled into static assets via Vite (`dist/`).
- **Backend / AI Gateway**: Vercel Serverless Functions running on Node.js 26 (`api/ai/*.ts`).
- **Routing**: Static assets are served from `dist/`, API requests are dispatched to `api/*`, and client-side page refreshes are rewritten to `/index.html` via `vercel.json`.

```
                        +---------------------------+
                        |      User Browser         |
                        +-------------+-------------+
                                      |
                 +--------------------+--------------------+
                 |                                         |
        [GET / (Static Assets)]                 [POST /api/ai/explain]
                 |                                         |
                 v                                         v
       +--------------------+                    +--------------------+
       |  Vite SPA (dist/)  |                    | Vercel Serverless  |
       |  - Monaco Editor   |                    | - Node.js 26       |
       |  - Web Worker      |                    | - 9s Deadline      |
       |  - Playback Store  |                    | - Zod Validation   |
       +--------------------+                    +---------+----------+
                                                           |
                                                (Secret Server-Side)
                                                           |
                                                           v
                                                 +--------------------+
                                                 | Google Gemini API  |
                                                 | (gemini-3.8-flash) |
                                                 +--------------------+
```

---

## 2. Prerequisites

Before deploying, ensure you have:

1. **Vercel Account**: [https://vercel.com](https://vercel.com)
2. **GitHub Account**: Repository pushed to GitHub (e.g., `https://github.com/KairavGala/CodeFlow.git`)
3. **Google Gemini API Key**: Acquired from [Google AI Studio](https://aistudio.google.com/)
4. **Node.js**: `v26.x` recommended (minimum `v20.x`)

---

## 3. Required Environment Variables

Configure these environment variables in your Vercel Project Settings (**Settings** $\to$ **Environment Variables**):

| Variable Name | Required | Default Value | Description |
| :--- | :---: | :---: | :--- |
| `GEMINI_API_KEY` | **YES** | *(None)* | Your secret Google Gemini API key. Stored strictly server-side. |
| `GEMINI_MODEL` | No | `gemini-3.8-flash` | The Gemini model identifier to invoke. |
| `AI_REQUEST_DEADLINE_MS` | No | `9000` | Overall server-side request deadline in milliseconds ($\le 9\text{s}$). |
| `ENABLE_DIAGNOSTICS_ENDPOINT` | No | `false` | Set to `true` if you wish to enable the `/api/ai/verify` endpoint in production. |

> [!CAUTION]
> **Zero Client Secret Exposure**: Never prefix `GEMINI_API_KEY` with `VITE_`. Any variable prefixed with `VITE_` is automatically bundled into public client JavaScript.

---

## 4. Deployment Methods

### Method A: Deploy via Vercel Web Dashboard (Recommended)

1. Log in to [Vercel](https://vercel.com/dashboard).
2. Click **"Add New..."** $\to$ **"Project"**.
3. Import your GitHub repository (`CodeFlow`).
4. In the **Configure Project** screen:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `./`
   - **Build Command**: `npm run build` (or `tsc --noEmit && vite build`)
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
5. Expand **Environment Variables**:
   - Add `GEMINI_API_KEY` with your secret key value.
   - Select environments: **Production**, **Preview**, and **Development**.
6. Click **"Deploy"**.
7. Vercel will install dependencies, compile the TypeScript bundle, build static assets, and deploy the serverless functions.

---

### Method B: Deploy via Vercel CLI

If you have the Vercel CLI installed:

```bash
# 1. Install Vercel CLI globally (if not already installed)
npm install -g vercel

# 2. Log in to your Vercel account
vercel login

# 3. Navigate to the project root
cd C:\Projects\CodeFlow

# 4. Link the repository to Vercel
vercel link

# 5. Add your server-side API key
vercel env add GEMINI_API_KEY production
vercel env add GEMINI_API_KEY preview

# 6. Deploy a preview build
vercel

# 7. Deploy to production
vercel --prod
```

---

## 5. Deployment Configuration (`vercel.json`)

The repository includes a pre-configured [`vercel.json`](file:///C:/Projects/CodeFlow/vercel.json):

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "functions": {
    "api/**/*.ts": {
      "maxDuration": 15
    }
  },
  "rewrites": [
    {
      "source": "/api/(.*)",
      "destination": "/api/$1"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

- **`maxDuration: 15`**: Configures Vercel function duration to 15 seconds. CodeFlow's server-side logic enforces an internal 9,000ms deadline, guaranteeing clean error responses without timing out at the platform layer.
- **Rewrites**: Ensures all `/api/*` endpoints map directly to serverless functions, while all other paths route cleanly to `/index.html` for single-page client routing.

---

## 6. Post-Deployment Verification Checklist

Once your deployment is live at `https://<your-project>.vercel.app`:

1. **Health Check**:
   Visit `https://<your-project>.vercel.app/api/ai/health` in your browser.
   - Expected response status: `200 OK`
   - Expected JSON:
     ```json
     {
       "status": "ok",
       "configured": true,
       "model": "gemini-3.8-flash",
       "deadlineMs": 9000,
       "environment": "production",
       "timestamp": "2026-..."
     }
     ```
2. **Visual Debugger**:
   Open `https://<your-project>.vercel.app`.
   - Verify the Monaco Editor renders with line numbers.
   - Click **"Execute"** $\to$ status turns green ("Ready") with recorded steps.
   - Use playback controls (Step Forward, Backward, Play) to verify state updates in Scope, Call Stack, and Heap panels.
3. **AI Learning Assistant**:
   - Verify the AI Assistant panel is visible on the right.
   - Click **"Explain Step"** or type a question.
   - Check that the explanation arrives or a safe classified error card is displayed if the upstream provider is unavailable.
4. **Security Check**:
   - Open Browser Developer Tools $\to$ **Network** tab.
   - Verify no requests contain `GEMINI_API_KEY`.
   - Filter by `.js` bundle files and search for your API key string; verify zero matches.

---

## 7. Troubleshooting

| Symptom | Probable Cause | Resolution |
| :--- | :--- | :--- |
| **Healthcheck returns `"configured": false`** | `GEMINI_API_KEY` missing in Vercel environment variables. | Go to Vercel Dashboard $\to$ Settings $\to$ Environment Variables, add `GEMINI_API_KEY`, and trigger a redeployment. |
| **Explanation returns 503 `AI_UPSTREAM_UNAVAILABLE`** | Google Gemini service high demand or rate limits. | The gateway safely handles this. Click "Retry Request" in the AI panel. |
| **Page refresh returns 404** | Missing SPA rewrite rule in `vercel.json`. | Ensure `vercel.json` contains the `/(.*) -> /index.html` rewrite. |
| **Vite build failure on Vercel** | Outdated Node.js runtime. | In `package.json`, ensure `"engines": { "node": "26.x" }` is specified, or set Node.js version to 22.x/24.x/26.x in Vercel General Settings. |
