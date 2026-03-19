const mongoose = require('mongoose');

const SystemPromptSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      unique: true
    },
    description: {
      type: String,
      default: ""
    },
    prevalidationContent: {
      type: String,
      required: true
    },
    content: {
      type: String,
      required: true
    },
    folder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Folder",
      default: null
    },
  }, { timestamps: true, });

module.exports = mongoose.model("SystemPrompt", SystemPromptSchema);
