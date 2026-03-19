const mongoose = require("mongoose");

const SubjectiveResponseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubjectiveQuestion",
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

    // Snapshot of question data at submission time
    questionSnapshot: {
      questionNum: Number,
      question: String,
      folder: {
        id: { type: mongoose.Schema.Types.ObjectId, default: null },
        name: { type: String, default: "Uncategorized" },
        totalQuestionsAtSubmit: { type: Number, default: 1 },
        isMaster: { type: Boolean, default: false },
      },
    },
    attempt: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SubjectiveResponse", SubjectiveResponseSchema);
