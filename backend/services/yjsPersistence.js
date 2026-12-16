const Y = require('yjs');
const Document = require('../models/Document');
const DocumentUpdate = require('../models/DocumentUpdate');

const persistenceOrigin = Symbol('mongodb-persistence');
const loadingDocuments = new Map();
const pendingWrites = new Map();

function toUpdateBytes(value) {
  if (Buffer.isBuffer(value)) return new Uint8Array(value);
  if (value?.buffer && Buffer.isBuffer(value.buffer)) {
    return new Uint8Array(value.buffer);
  }
  if (typeof value?.value === 'function') {
    return new Uint8Array(value.value(true));
  }
  return new Uint8Array(value);
}

function removePendingWrite(docName, writes, writePromise) {
  writes.delete(writePromise);
  if (writes.size === 0 && pendingWrites.get(docName) === writes) {
    pendingWrites.delete(docName);
  }
}

function trackWrite(docName, writePromise) {
  let writes = pendingWrites.get(docName);
  if (!writes) {
    writes = new Set();
    pendingWrites.set(docName, writes);
  }

  writes.add(writePromise);
  writePromise.then(
    () => removePendingWrite(docName, writes, writePromise),
    (error) => {
      removePendingWrite(docName, writes, writePromise);
      console.error(`Failed to persist Yjs update for document ${docName}:`, error);
    }
  );
}

const persistence = {
  // y-websocket calls bindState when a room is first created.
  // The WebSocket connection handler waits for this promise before syncing clients.
  bindState(docName, ydoc) {
    const loading = (async () => {
      const document = await Document.findById(docName).select('content').lean();

      if (!document) {
        throw new Error(`Document ${docName} does not exist`);
      }

      // Restore the legacy full-state snapshot, if one exists.
      if (document.content) {
        Y.applyUpdate(
          ydoc,
          new Uint8Array(Buffer.from(document.content, 'base64')),
          persistenceOrigin
        );
      }

      // Replay incremental updates written after the legacy snapshot.
      const updates = await DocumentUpdate.find({ documentId: docName })
        .sort({ createdAt: 1, _id: 1 })
        .select('update')
        .lean();

      for (const entry of updates) {
        Y.applyUpdate(ydoc, toUpdateBytes(entry.update), persistenceOrigin);
      }

      // Persist every subsequent Yjs update. Yjs updates are idempotent,
      // so replaying an update after a restart is safe.
      ydoc.on('update', (update, origin) => {
        if (origin === persistenceOrigin) return;

        const writePromise = DocumentUpdate.create({
          documentId: docName,
          update: Buffer.from(update),
        });

        trackWrite(docName, writePromise);
      });
    })();

    loadingDocuments.set(docName, loading);
    loading.catch((error) => {
      if (loadingDocuments.get(docName) === loading) {
        loadingDocuments.delete(docName);
      }
      console.error(`Failed to load persisted document ${docName}:`, error);
    });

    return loading;
  },

  async writeState(docName) {
    // Wait for all updates observed before the final client disconnect to finish.
    const writes = [...(pendingWrites.get(docName) || [])];
    await Promise.allSettled(writes);
  },
};

function waitForDocumentLoad(docName) {
  return loadingDocuments.get(docName) || Promise.resolve();
}

module.exports = {
  persistence,
  waitForDocumentLoad,
};
