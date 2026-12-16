# Collaborative Document Editor

A Google Docs-inspired collaborative editor built with React, Quill, Yjs, WebSockets, Express, and MongoDB.

## Features

- Create and list documents.
- Edit documents collaboratively in real time with Quill and Yjs.
- Persist Yjs document updates in MongoDB so edits survive backend restarts.
- Restore existing legacy Base64 Yjs snapshots when a room is first opened.
- Run the REST API and Yjs WebSocket service on one backend port.
- Configure frontend API and WebSocket URLs through Vite environment variables.

## Architecture

- **Frontend:** React, Vite, Tailwind CSS, Quill, Yjs, y-quill, y-websocket.
- **Backend:** Node.js, Express, Mongoose, y-websocket.
- **Database:** MongoDB Atlas or local MongoDB.
- **Collaboration:** Yjs CRDT updates synchronized by y-websocket.

When a client opens a document, the backend loads the legacy snapshot (if present) and replays that document's persisted incremental Yjs updates before allowing WebSocket synchronization. New Yjs updates are stored as binary records in the `documentupdates` collection. Yjs updates are idempotent, so replaying an update after a restart is safe.

The previous `documents.content` snapshot field is retained for backwards compatibility. New clients no longer save full snapshots from the browser; persistence is handled by the backend.

> The current persistence implementation is intended for a single backend process. Multi-instance deployments need shared room coordination and a distributed persistence strategy. Authentication and per-document access control are not included yet.

## Project Structure

```
backend/
  index.js
  models/
    Document.js
    DocumentUpdate.js
  routes/
    documents.js
  services/
    yjsPersistence.js
  package.json
  package-lock.json
frontend/
  client/
    src/
      components/Editor.jsx
      pages/
        Home.jsx
        DocPage.jsx
```

## Getting Started

### Prerequisites

- Node.js 20.19.0 or later (required by the backend's Mongoose dependency).
- MongoDB Atlas connection string or local MongoDB instance.

### 1. Configure the backend

From the repository root:

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
PORT=4000
```

Keep your real `.env` file private; do not commit database credentials.

Start the backend:

```bash
npm run dev
```

This starts both the Express API and the Yjs WebSocket endpoint on port `4000`.

### 2. Configure the frontend

In another terminal:

```bash
cd frontend/client
npm install
```

Optionally create `frontend/client/.env`:

```env
VITE_API_URL=http://localhost:4000
VITE_WS_URL=ws://localhost:4000
```

These are the defaults for local development. For deployment, set them to the public HTTPS API URL and corresponding WSS URL (for example, `https://api.example.com` and `wss://api.example.com`).

Start Vite:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## API

All REST endpoints are served from `http://localhost:4000/api/documents`.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/documents` | List documents |
| POST | `/api/documents` | Create a document with `{ "title": "..." }` |
| GET | `/api/documents/:id/content` | Read the legacy snapshot field |
| PUT | `/api/documents/:id/content` | Update the legacy snapshot field (backwards compatibility) |

Collaborative editing uses the WebSocket endpoint on the same host and port. The room name is the MongoDB document ID.

## Persistence notes

- Document metadata remains in the `documents` collection.
- Incremental Yjs updates are stored in `documentupdates`.
- Existing Base64 snapshots in `documents.content` are loaded before incremental updates.
- When the last collaborator disconnects from a document, the backend waits for pending update writes, saves a full Yjs state snapshot to `documents.content`, and then deletes that document's old update records.
- If an incremental update cannot be saved, the backend retries it with an increasing delay (capped at 30 seconds). The write remains pending, so room compaction cannot finish and a newly opened room waits for the existing room's persistence work.
- Snapshot saving happens before update deletion. If snapshot persistence fails, the already-persisted incremental update records are retained so the document can still be restored.
- Room loading and compaction are serialized per document to prevent a newly opened room from loading while an older room is compacting.
- Retry behaviour protects against temporary MongoDB write failures while the backend process remains running. It is not a guarantee against a backend process crash or machine failure while an update exists only in memory; use MongoDB backups and reliable infrastructure for production data durability.
- Compaction is triggered when a room becomes idle; it is not a timed background job. A document that stays continuously open will continue accumulating update records until its room becomes idle.
- Back up MongoDB before deploying schema or persistence changes.

## Scripts

### Backend

- `npm run dev` — Start the API and WebSocket server with nodemon.
- `npm start` — Start the API and WebSocket server.

### Frontend

- `npm run dev` — Start the Vite development server.
- `npm run build` — Build the frontend.
- `npm run lint` — Run ESLint.
- `npm run preview` — Preview the production build.
