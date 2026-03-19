const mongoose = require("mongoose");

const LevelResponseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    levelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Level",
      required: true,
    },
    userAnswer: {
      type: String,
      required: true,
    },
    assessment: {
      type: Object,
      required: true,
    },

    // Snapshot of level data at submission time
    levelSnapshot: {
      levelNum: Number,
      levelName: String,
      description: String,
      task: String,
      tag: String,
      image: {
        id: mongoose.Schema.Types.ObjectId,
      },
      folder: {
        id: { type: mongoose.Schema.Types.ObjectId, default: null },
        name: { type: String, default: "Uncategorized" },
        totalLevelsAtSubmit: { type: Number, default: 1 }
      },
    },
    attempt: { type: Number, required: true },
  }, { timestamps: true }
);

module.exports = mongoose.model("LevelResponse", LevelResponseSchema);
