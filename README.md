# Collaborative Document Editor

A Google Docs-like collaborative document editor with a modern React frontend, Express/MongoDB backend, and real-time editing powered by Yjs and y-websocket.

---

## Features

- Create and list documents
- Real-time collaborative editing using Quill and Yjs
- Persistent document metadata in MongoDB
- Modern React frontend with Tailwind CSS
- Shareable document URLs for collaboration

---

## Project Structure

```
backend/
  .env
  index.js
  package.json
  models/
    Document.js
  routes/
    documents.js
frontend/
  client/
    .gitignore
    eslint.config.js
    index.html
    package.json
    README.md
    vite.config.js
    public/
      vite.svg
    src/
      App.jsx
      index.css
      main.jsx
      assets/
        react.svg
      components/
        Editor.jsx
      pages/
        DocPage.jsx
        Home.jsx
```

---

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB Atlas account or local MongoDB instance

### Backend Setup

1. **Install dependencies:**
   ```sh
   cd backend
   npm install
   ```

2. **Configure environment variables in `.env`:**
   ```
   MONGO_URI=your_mongodb_connection_string
   PORT=4000
   ```

3. **Start the backend server:**
   ```sh
   npm run dev
   ```

4. **Start the Yjs WebSocket server (for real-time collaboration):**
   ```sh
   npm run start:ws
   ```

### Frontend Setup

1. **Install dependencies:**
   ```sh
   cd frontend/client
   npm install
   ```

2. **Start the development server:**
   ```sh
   npm run dev
   ```

3. **Open [http://localhost:5173](http://localhost:5173) in your browser.**

---

## Usage

- On the homepage, create a new document or select an existing one.
- Edit the document in real-time with others by sharing the document URL.
- All changes are synchronized instantly between users.

---

## Scripts

### Backend

- `npm run dev` — Start backend server with nodemon
- `npm run start` — Start backend server
- `npm run start:ws` — Start Yjs WebSocket server (port 1234)

### Frontend

- `npm run dev` — Start frontend dev server
- `npm run build` — Build frontend for production
- `npm run preview` — Preview production build

---

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, Quill, Yjs, y-websocket
- **Backend:** Express, MongoDB, Mongoose, y-websocket
- **Real-time:** Yjs, y-websocket

---

## API Endpoints

### Backend (`/api/documents`)

- `GET /` — List all documents
- `POST /` — Create a new document (`{ title }`)
- `PUT /:id/content` — Save document snapshot (`{ content }`)

---

## Environment Variables

- `MONGO_URI` — MongoDB connection string
- `PORT` — Port for backend server (default: 4000)

---

Inspired by Google Docs 