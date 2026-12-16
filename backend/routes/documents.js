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

router.put('/:id/content', async (req, res) => {
  try {
    const { content } = req.body
    await Document.findByIdAndUpdate(req.params.id, { content })
    res.json({ success: true })
  } catch (err) {
    console.error('Error saving snapshot:', err)
    res.status(500).json({ success: false, error: err.message })
  }
})

// Get saved document content
router.get('/:id/content', async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);

    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    res.json({
      success: true,
      content: doc.content,
    });
  } catch (err) {
    console.error('Error fetching document content:', err);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch document content',
    });
  }
});

module.exports = router;
