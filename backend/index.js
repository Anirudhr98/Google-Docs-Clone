// server/index.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { setupWSConnection } = require('y-websocket/bin/utils');
const WebSocket = require('ws');

const documentRoutes = require('./routes/documents');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/documents', documentRoutes);

// HTTP + WebSocket servers
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
wss.on('connection', (conn, req) => {
  setupWSConnection(conn, req);
});

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  server.listen(process.env.PORT, () =>
    console.log(`🚀 Server listening on http://localhost:${process.env.PORT}`)
  );
}).catch(err => console.error(err));
