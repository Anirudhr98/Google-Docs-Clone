// server/routes/documents.js
const express = require('express');
const router = express.Router();
const Document = require('../models/Document');

// Create new document
router.post('/', async (req, res) => {
  const doc = new Document({ title: req.body.title });
  await doc.save();
  res.json(doc);
});

// List all docs
router.get('/', async (req, res) => {
  const docs = await Document.find().sort({ createdAt: -1 });
  res.json(docs);
});

module.exports = router;
