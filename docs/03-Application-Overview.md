# PromptCred — Application Overview

A short reference for what **PromptCred** is and how it works.

---

## What is PromptCred?

**PromptCred** is a **prompt engineering assessment platform**. It lets:

- **Users** take assessments: Multiple Choice Questions (MCQ), open-ended (subjective) questions, and gamified levels.
- **Admins** manage questions, folders, evaluation metrics, system prompts, companies/departments, and view reports.

Assessments are organized by **folders** (e.g. by topic or company). Subjective and level answers are evaluated by an **AI service (LiteLLM)** using configurable system prompts and evaluation metrics.

---

## High-Level Architecture

| Layer        | Technology        | Purpose                                      |
|-------------|-------------------|----------------------------------------------|
| **Frontend**| React (Vite)      | SPA with OAuth login, dashboards, assessments |
| **Backend** | Node.js / Express | REST API, auth, business logic, LLM calls     |
| **Database**| MongoDB (Mongoose)| Users, questions, responses, metrics, etc.  |
| **Auth**    | Keycloak / OAuth  | Login; JWT used for `/ptc/api/user/me`       |
| **AI**      | LiteLLM           | Scoring and feedback for subjective/level    |

- **Base path:** All APIs are under `/ptc` (e.g. `GET /ptc/api/user/me`, `POST /ptc/api/mcqResponses/submit`).
- **Server port:** Default `7001`; client dev often `3000`.

---

## Main User Flows

1. **Login**  
   User opens app → no token → Login page → redirect to Keycloak → auth → callback with code → app exchanges code for access token → token stored (in memory) → `GET /ptc/api/user/me` loads profile → user sees protected app.

2. **MCQ assessment**  
   User opens MCQ assessment → questions loaded from `/ptc/api/mcq` (active questions in active folders) → user selects answers → submit to `POST /ptc/api/mcqResponses/submit` → server compares with correct answers, saves batch and updates `User.progress.completedMCQs` → frontend shows results (e.g. `/mcq/results/:batchId`).

3. **Subjective assessment**  
   User opens subjective assessment → picks question → submits answer to `POST /ptc/api/subjectiveResponses/submit` → server checks attempt limit → runs **pre-validation** (LLM) → if pass, runs **full evaluation** (LLM) → score/feedback stored in `SubjectiveResponse`, token usage logged on User → result shown to user.

4. **Dashboard**  
   **Admins/superadmins:** Admin dashboard (user management, evaluation metrics, sections/folders, etc.).  
   **Regular users:** User dashboard (profile, attempts, reports).

---

## Core Data Concepts

- **User** — From JWT/Keycloak; has `role` (user | admin | superadmin), `company_id`, `department_id`, `progress` (e.g. completed MCQs, subjective questions, levels), and optional `litellm_api_key` and `token_logs`.
- **Folder** — Groups content by `area`: mcq, subjectivequestion, level, or prompt. Can be restricted by company/department via attachments.
- **MCQQuestion / SubjectiveQuestion / Level** — Assessment content; reference Folder, and (where applicable) EvaluationMetric or SystemPrompt.
- **MCQResponse / SubjectiveResponse / LevelResponse** — One per user per question/level attempt; store answer, score/feedback, and often a snapshot of the question at submit time.
- **EvaluationMetric** — Named criteria (e.g. clarity, relevance) used in scoring; category can be required or optional.
- **SystemPrompt** — Template for LLM evaluation (prevalidation + main evaluation) for subjective questions and levels.

---

## Where to Find Things

| What you need           | Where to look                                      |
|-------------------------|----------------------------------------------------|
| Server entry & routes   | `server/server.js`                                |
| Auth (JWT, create user) | `server/middleware/auth.js`                        |
| MCQ submit logic        | `server/routes/mcqResponses.js`                    |
| Subjective submit + LLM | `server/routes/subjectiveResponses.js`, `utils/inferenceUtil.js` |
| Evaluation metrics API  | `server/routes/evaluationMetrics.js`              |
| Frontend routing & auth | `client/src/App.jsx`, `client/src/context/AuthContext.jsx` |
| API base URL & endpoints| `client/src/services/api.js`, `client/src/apiEndpoints.js` |
| Structure summaries     | `server/SERVER_STRUCTURE.txt`, `client/CLIENT_STRUCTURE.txt` |

---

## Document Index

| Document | Contents |
|----------|----------|
| [01-Project-Flow-Diagrams.md](./01-Project-Flow-Diagrams.md) | Server init & request handling; MCQ and subjective submission sequences; frontend routing, auth, and login-to-assessment flow. |
| [02-Backend-Detailed-Flows-Architecture.md](./02-Backend-Detailed-Flows-Architecture.md) | Data model (ER), evaluation metrics workflow, detailed server architecture. |
| [03-Application-Overview.md](./03-Application-Overview.md) | This file — high-level summary and quick reference. |
| [README.md](./README.md) | Docs folder index and how to use the diagrams. |
