const Y = require('yjs');
const Document = require('../models/Document');
const DocumentUpdate = require('../models/DocumentUpdate');

const persistenceOrigin = Symbol('mongodb-persistence');
const loadingDocuments = new Map();
const pendingWrites = new Map();
const documentLocks = new Map();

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

// Serialize room loading and compaction for each document. y-websocket removes
// an idle room from its in-memory cache before writeState finishes, so a new
// room must wait until the old room has completed its snapshot-and-prune cycle.
function withDocumentLock(docName, task) {
  const previous = documentLocks.get(docName) || Promise.resolve();
  const current = previous.catch(() => {}).then(task);
  const tracked = current.finally(() => {
    if (documentLocks.get(docName) === tracked) {
      documentLocks.delete(docName);
    }
  });

  documentLocks.set(docName, tracked);
  return tracked;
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
    const loading = withDocumentLock(docName, async () => {
      const document = await Document.findById(docName).select('content').lean();

      if (!document) {
        throw new Error(`Document ${docName} does not exist`);
      }

      // Restore the latest full-state snapshot, if one exists.
      if (document.content) {
        Y.applyUpdate(
          ydoc,
          new Uint8Array(Buffer.from(document.content, 'base64')),
          persistenceOrigin
        );
      }

      // Replay incremental updates written after the latest snapshot.
      const updates = await DocumentUpdate.find({ documentId: docName })
        .sort({ createdAt: 1, _id: 1 })
        .select('update')
        .lean();

      for (const entry of updates) {
        Y.applyUpdate(ydoc, toUpdateBytes(entry.update), persistenceOrigin);
      }

      // Persist every subsequent Yjs update.
      ydoc.on('update', (update, origin) => {
        if (origin === persistenceOrigin) return;

        const writePromise = DocumentUpdate.create({
          documentId: docName,
          update: Buffer.from(update),
        });

        trackWrite(docName, writePromise);
      });
    });

    loadingDocuments.set(docName, loading);
    loading.then(
      () => {
        if (loadingDocuments.get(docName) === loading) {
          loadingDocuments.delete(docName);
        }
      },
      (error) => {
        if (loadingDocuments.get(docName) === loading) {
          loadingDocuments.delete(docName);
        }
        console.error(`Failed to load persisted document ${docName}:`, error);
      }
    );

    return loading;
  },

  async writeState(docName, ydoc) {
    return withDocumentLock(docName, async () => {
      try {
        // No clients remain in this y-websocket room. Drain every update write
        // before taking the snapshot so the snapshot includes persisted edits.
        while (pendingWrites.has(docName)) {
          const writes = [...pendingWrites.get(docName)];
          await Promise.allSettled(writes);
        }

        const snapshot = Buffer.from(Y.encodeStateAsUpdate(ydoc)).toString('base64');

        // Save the complete state first. Never prune updates unless this succeeds.
        const savedDocument = await Document.findByIdAndUpdate(
          docName,
          { content: snapshot },
          { new: true, runValidators: true }
        );

        if (!savedDocument) {
          throw new Error(`Cannot compact missing document ${docName}`);
        }

        // If deletion fails, replaying these updates on top of the snapshot is
        // harmless because Yjs updates are idempotent.
        const result = await DocumentUpdate.deleteMany({ documentId: docName });

        console.info(
          `Compacted document ${docName}: saved snapshot and removed ${result.deletedCount} update records.`
        );
      } catch (error) {
        // Keep the update records if snapshot creation or persistence fails.
        // y-websocket can then safely destroy this idle in-memory room.
        console.error(`Snapshot compaction failed for document ${docName}; updates were retained:`, error);
      }
    });
  },
};

function waitForDocumentLoad(docName) {
  return loadingDocuments.get(docName) || Promise.resolve();
}

module.exports = {
  persistence,
  waitForDocumentLoad,
};
