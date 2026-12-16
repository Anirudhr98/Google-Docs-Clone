const mongoose = require('mongoose');

const DocumentUpdateSchema = new mongoose.Schema(
  {
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      required: true,
      index: true,
    },
    update: {
      type: Buffer,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

// Updates are replayed in creation order when a collaborative room starts.
DocumentUpdateSchema.index({ documentId: 1, createdAt: 1, _id: 1 });

module.exports = mongoose.model('DocumentUpdate', DocumentUpdateSchema);
