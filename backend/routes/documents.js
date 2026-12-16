const express = require('express');
const mongoose = require('mongoose');
const Document = require('../models/Document');

const router = express.Router();

function isValidDocumentId(id) {
  return mongoose.isValidObjectId(id);
}

// Create a document.
router.post('/', async (req, res) => {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';

  if (title.length > 120) {
    return res.status(400).json({
      success: false,
      message: 'Document title must be 120 characters or fewer.',
    });
  }

  const document = await Document.create({
    title: title || 'Untitled Document',
  });

  return res.status(201).json(document);
});

// List documents, newest first.
router.get('/', async (_req, res) => {
  const documents = await Document.find()
    .select('_id title createdAt')
    .sort({ createdAt: -1 })
    .lean();

  return res.json(documents);
});

// Legacy snapshot endpoint retained for backwards compatibility.
// New collaborative edits are persisted by the Yjs WebSocket server.
router.put('/:id/content', async (req, res) => {
  if (!isValidDocumentId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid document ID.' });
  }

  if (typeof req.body.content !== 'string') {
    return res.status(400).json({ success: false, message: 'Content must be a Base64 string.' });
  }

  const document = await Document.findByIdAndUpdate(
    req.params.id,
    { content: req.body.content },
    { new: true, runValidators: true }
  );

  if (!document) {
    return res.status(404).json({ success: false, message: 'Document not found.' });
  }

  return res.json({ success: true });
});

// Return the legacy snapshot. New clients receive the current Yjs state over WebSocket.
router.get('/:id/content', async (req, res) => {
  if (!isValidDocumentId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid document ID.' });
  }

  const document = await Document.findById(req.params.id).select('content').lean();

  if (!document) {
    return res.status(404).json({ success: false, message: 'Document not found.' });
  }

  return res.json({
    success: true,
    content: document.content || '',
  });
});

module.exports = router;
