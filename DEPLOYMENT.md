# InterviewIQ.AI — Production Deployment Guide

This guide covers deploying **InterviewIQ.AI** using:
- **Frontend**: Vercel (`client/`)
- **Backend**: Render (`server/`)
- **Database**: MongoDB Atlas
- **Auth & File Storage**: Firebase Authentication + Firebase Storage

---

## 1. Prerequisites & Credentials

Before deploying, prepare the following:
1. **MongoDB Atlas**
   - Create a cluster and database user.
   - Network Access: allow `0.0.0.0/0` (or Render's outbound IPs) for Render connectivity.
   - Connection string format:
     `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/interviewiq?retryWrites=true&w=majority`
2. **Firebase Project (`interviewiq-73b5b` or your own)**
   - **Authentication**: Enable **Google** sign-in provider.
   - **Storage**: Enable Firebase Storage and deploy `storage.rules` (using `firebase deploy --only storage` or pasting `storage.rules` in Firebase Console -> Storage -> Rules).
   - **Service Account**: Go to **Project Settings -> Service Accounts -> Generate new private key**. Extract `project_id`, `client_email`, and `private_key`.
3. **OpenRouter API Key**
   - Generate/rotate your key at [openrouter.ai](https://openrouter.ai/). *(Rotate any key that was previously stored in an unignored `.env` file.)*

---

## 2. Local Development Setup

### Backend (`server/`)
1. Copy `server/.env.example` to `server/.env` and fill in:
   - `MONGODB_URL`
   - `JWT_SECRET`
   - `ADMIN_JWT_SECRET`
   - `OPENROUTER_API_KEY`
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_STORAGE_BUCKET`
2. Create the single administrator account (after MongoDB is connected):
   ```bash
   cd server
   npm install
   # Optionally pass ADMIN_ID and ADMIN_PASSWORD via env, or answer interactive prompts:
   npm run setup:admin
   ```
   *(If you set `ADMIN_PASSWORD` temporarily in `server/.env`, remove it immediately after running `npm run setup:admin`.)*
3. Start backend:
   ```bash
   npm run dev
   ```
3. Verify health at `http://localhost:8000/api/health` — confirm `"database": "connected"` and `"firebaseAdmin": "configured"`.

### Frontend (`client/`)
1. Copy `client/.env.example` to `client/.env` and ensure `VITE_SERVER_URL=http://localhost:8000` and all `VITE_FIREBASE_*` values are set.
2. Install & start:
   ```bash
   cd client
   npm install
   npm run dev
   ```

---

## 3. Deploy Backend to Render

1. Push the repository to GitHub (ensure `.env` files are NOT committed; `.gitignore` ignores them).
2. In Render Dashboard:
   - Click **New + -> Blueprint** (uses `render.yaml`) OR **New + -> Web Service**.
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Set Environment Variables in Render:
   - `NODE_ENV=production`
   - `PORT=8000`
   - `MONGODB_URL=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong random 32+ char secret>`
   - `ADMIN_JWT_SECRET=<separate strong random 32+ char secret>`
   - `OPENROUTER_API_KEY=<your OpenRouter key>`
   - `OPENROUTER_MODEL=openai/gpt-4o-mini`
   - `FIREBASE_PROJECT_ID=<your project id>`
   - `FIREBASE_CLIENT_EMAIL=<your service account email>`
   - `FIREBASE_PRIVATE_KEY=<your private key with \n escapes>`
   - `FIREBASE_STORAGE_BUCKET=<your bucket, e.g. interviewiq-73b5b.firebasestorage.app>`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`
4. Deploy and verify `https://<your-render-service>.onrender.com/api/health`.

---

## 4. Deploy Frontend to Vercel

1. In Vercel Dashboard, click **Add New -> Project** and import your GitHub repo.
2. Configure Build Settings:
   - **Root Directory**: `client`
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - SPA routing is handled automatically by `client/vercel.json`.
3. Add Environment Variables in Vercel:
   - `VITE_FIREBASE_APIKEY`
   - `VITE_FIREBASE_AUTHDOMAIN`
   - `VITE_FIREBASE_PROJECTID`
   - `VITE_FIREBASE_STORAGEBUCKET`
   - `VITE_FIREBASE_MESSAGINGSENDERID`
   - `VITE_FIREBASE_APPID`
   - `VITE_SERVER_URL=https://<your-render-service>.onrender.com`
4. Deploy Vercel and copy your production URL (`https://<your-vercel-app>.vercel.app`).

---

## 5. Post-Deployment Checklist

1. **Firebase Authorized Domains**: In Firebase Console -> **Authentication -> Settings -> Authorized domains**, add `<your-vercel-app>.vercel.app`.
2. **CORS**: Confirm `CLIENT_URL` and `CORS_ORIGINS` on Render match your exact Vercel production domain (and preview URLs if needed), without a trailing slash.
3. **End-to-End Smoke Test**:
   - Sign in with Google on Vercel.
   - Upload a PDF resume -> verify extracted skills/projects & Firebase Storage upload.
   - Start a free interview, submit answers, finish interview, view report, download PDF, and refresh `/history` and `/report/:id` to confirm Vercel SPA rewrites work.
   - Open `https://<your-vercel-app>.vercel.app/admin` and verify Admin login, dashboard stats, users, and interviews load properly.
