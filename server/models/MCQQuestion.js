const mongoose = require("mongoose");

const MCQQuestionSchema = new mongoose.Schema({
  questionNum: {
    type: Number,
    required: true
  },
  question: {
    type: String,
    required: true
  },
  options: [{
    text: {
      type: String,
      required: true
    }
  }],
  correctAnswers: {
    type: [Number],
    required: true, // array of indices
  },
  rationale: {
    type: String,
    required: true
  }, // explanation for the correct answer
  questionType: {
    type: String,
    enum: ["single", "multiple"],
    default: "single",
    required: true,
  },
  folder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Folder",
    required: true,
  },
  active: {
    type: Boolean,
    default: true,
    required: true,
  },
  bloomsLevel: {
    type: String,
    enum: [
      "remember",
      "understand",
      "apply",
      "analyze",
      "evaluate",
    ],
    required: true,
  },
  diagnosticMetric: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "DiagnosticMetric",
    required: true,
  },
}, { timestamps: true });

MCQQuestionSchema.index({ folder: 1, questionNum: 1 }, { unique: true });

module.exports = mongoose.model("MCQQuestion", MCQQuestionSchema);
