const mongoose = require('mongoose');

const goldenImageSchema = new mongoose.Schema(
  {
    imageUrl: {
      type: String,
      required: true,
    },
    imagePath: {
      type: String,
      required: true,
    },
    uploadedBy: {
      type: String,
      default: 'admin',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('GoldenImage', goldenImageSchema);
