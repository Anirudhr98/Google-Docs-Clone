require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
const yWebSocketUtils = require('y-websocket/bin/utils');

const documentRoutes = require('./routes/documents');
const { persistence, waitForDocumentLoad } = require('./services/yjsPersistence');

const PORT = Number(process.env.PORT) || 4000;

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/api/documents', documentRoutes);

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Register persistence before accepting any collaborative connections.
yWebSocketUtils.setPersistence(persistence);

wss.on('connection', async (connection, request) => {
  let docName;

  try {
    docName = decodeURIComponent(new URL(request.url, 'http://localhost').pathname.slice(1));

    if (!mongoose.isValidObjectId(docName)) {
      connection.close(1008, 'Invalid document ID');
      return;
    }

    // Create/cache the Y.Doc first so bindState starts loading MongoDB data.
    yWebSocketUtils.getYDoc(docName);
    await waitForDocumentLoad(docName);

    if (connection.readyState === WebSocket.OPEN) {
      yWebSocketUtils.setupWSConnection(connection, request, { docName });
    }
  } catch (error) {
    console.error('Unable to initialize collaborative document:', error);
    if (docName) {
      const failedDocument = yWebSocketUtils.docs.get(docName);
      if (failedDocument) failedDocument.destroy();
      yWebSocketUtils.docs.delete(docName);
    }
    if (connection.readyState === WebSocket.OPEN) {
      connection.close(1011, 'Unable to load document');
    }
  }
});

async function start() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }

  await mongoose.connect(process.env.MONGO_URI);

  server.listen(PORT, () => {
    console.log(`API and Yjs WebSocket server listening on port ${PORT}`);
  });
}

start().catch((error) => {
  console.error('Server startup failed:', error);
  process.exit(1);
});

async function shutdown(signal) {
  console.log(`${signal} received. Closing server...`);
  wss.close();
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
