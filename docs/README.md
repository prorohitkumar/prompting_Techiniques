# PromptCred — Documentation

This folder contains reference documentation for the **PromptCred** application: flow diagrams, backend architecture, and an application overview.

---

## Documents

| # | Document | Description |
|---|----------|-------------|
| 1 | [01-Project-Flow-Diagrams.md](./01-Project-Flow-Diagrams.md) | **Project Flow Diagrams** — Verified sequence flows and flowcharts: server initialization, MCQ/subjective submission, frontend routing, OAuth login, and login-to-assessment flow. |
| 2 | [02-Backend-Detailed-Flows-Architecture.md](./02-Backend-Detailed-Flows-Architecture.md) | **Backend Detailed Flows & Architecture** — Data model (ER), evaluation metrics workflow (create/read/update/delete), and detailed server architecture (middleware, routes, utils, DB, external services). |
| 3 | [03-Application-Overview.md](./03-Application-Overview.md) | **Application Overview** — What PromptCred is, high-level architecture, main user flows (login, MCQ, subjective, dashboard), core data concepts, and where to find things in the codebase. |

---

## Viewing diagrams

The flowcharts and sequence diagrams are written in **Mermaid**. You can view them in:

- **GitHub / GitLab** — Rendered automatically in Markdown.
- **VS Code / Cursor** — Use a Markdown preview extension that supports Mermaid (e.g. “Markdown Preview Mermaid Support”).
- **Online** — Copy the ` ```mermaid ` blocks into [Mermaid Live Editor](https://mermaid.live).

---

## Quick reference

- **API base path:** `/ptc` (e.g. `GET /ptc/api/user/me`, `POST /ptc/api/mcqResponses/submit`).
- **Server:** `server/server.js` (Express, port 7001 by default).
- **Client:** `client/` (React + Vite), dev port often 3000.
- **Auth:** Keycloak/OAuth; JWT used for `GET /ptc/api/user/me`; token stored in memory on the client.
- **AI evaluation:** LiteLLM for subjective and level responses; prompts and metrics configured in the backend and DB.

For a short narrative overview and “where to find what,” see [03-Application-Overview.md](./03-Application-Overview.md).

---

## Other reference files (in repo)

- **Server structure:** `../server/SERVER_STRUCTURE.txt` — Folder and file layout for the backend.
- **Client structure:** `../client/CLIENT_STRUCTURE.txt` — Folder and file layout for the frontend.
