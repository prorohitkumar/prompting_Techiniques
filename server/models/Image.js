// models/Image.js
const mongoose = require('mongoose');

const ImageSchema = new mongoose.Schema({
  data: { type: String, required: true }, // base64 (no prefix)
  mimeType: { type: String, required: true },
  hash: { type: String, unique: true },   // sha256 for dedupe
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Image', ImageSchema);
