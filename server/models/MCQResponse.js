const mongoose = require("mongoose");

const MCQResponseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MCQQuestion",
      required: true,
    },
    batchId: {
      type: String,
      required: true,
      index: true,
    },
    selectedOptions: {
      type: [Number], // indices of selected options (e.g. [1, 2])
      required: true,
    },
    isCorrect: {
      type: Boolean,
      default: null,
    },
    // --- Snapshot of the question at the time of attempt ---
    questionSnapshot: {
      questionNum: Number,
      questionText: String,
      options: [
        {
          text: String,
        },
      ],
      correctAnswers: [Number],
      rationale: String,
      questionType: String,
      diagnosticMetric: {
        _id: { type: mongoose.Schema.Types.ObjectId, ref: "DiagnosticMetric" },
        name: String,
        dimensions: String,
      },
      folder: {
        _id: { type: mongoose.Schema.Types.ObjectId, ref: "Folder" },
        name: String,
      },
    },
    shuffleOrder: {
      type: Number,
      default: 0,
    },
  }, { timestamps: true }
);

module.exports = mongoose.model("MCQResponse", MCQResponseSchema);
