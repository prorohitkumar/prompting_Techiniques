# PromptCred

Prompt engineering assessment platform — MCQ, subjective, and gamified level assessments with AI-powered evaluation (LiteLLM).

## Tech stack

| Layer | Technology |
|-------|-------------|
| **Frontend** | React 19, Vite 7, React Router 7, Tailwind CSS 4, Chart.js, Framer Motion |
| **Backend** | Node.js 20, Express 5, Mongoose 8 |
| **Database** | MongoDB |
| **Auth** | Keycloak / OAuth (JWT) |
| **AI evaluation** | LiteLLM (chat completions API) |

## How to start

### Prerequisites

- Node.js 20+
- MongoDB (local or remote URI)
- Optional: Keycloak or OAuth provider for login

### Local development

1. **Backend (server)**

   ```bash
   cd server
   npm install
   ```

   Create a `.env` file in `server/` with:

   ```
   PORT=7001
   MONGO_URI=mongodb://localhost:27017/promptcred
   LITELLM_BASE_URL=https://your-litellm-provider/v1
   LITELLM_API_KEY=your-api-key
   LITELLM_MODEL=meta-llama-4-maverick-pro
   MAX_BUDGET=100
   ```

   ```bash
   npm run dev
   ```

   Server runs at `http://localhost:7001`.

2. **Frontend (client)**

   ```bash
   cd client
   npm install
   npm run dev
   ```

   Client runs at `http://localhost:3000`. The Vite dev server proxies `/ptc/api` to `localhost:7001`.

3. **Access the app**

   Open `http://localhost:3000/ptc`. The base path is `/ptc` for both frontend routes and API.

### Docker

```bash
docker-compose up --build
```

The app is served on ports 7000 and 7001. Set `MONGO_URI` and other variables in `docker-compose.yml` (or ensure `server/.env` is present for the build).

## Documentation

All reference documentation is in the **[docs](./docs/)** folder:

- **[docs/README.md](./docs/README.md)** — Index of all documents and how to view diagrams.
- **Flow diagrams** — Server init, MCQ/subjective submission, frontend auth and assessment flows.
- **Backend architecture** — Data models, evaluation metrics workflow, server layout.
- **Application overview** — What the app does, main flows, and where to find things in the code.

Quick start: read [docs/03-Application-Overview.md](./docs/03-Application-Overview.md) for a high-level understanding.

## Project layout

- **`server/`** — Express backend (API under `/ptc`, MongoDB, LiteLLM integration).
- **`client/`** — React frontend (Vite, OAuth/Keycloak login, dashboards, assessments).

See `server/SERVER_STRUCTURE.txt` and `client/CLIENT_STRUCTURE.txt` for detailed file structure.
