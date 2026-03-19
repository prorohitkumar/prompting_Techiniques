const mongoose = require('mongoose');

const SubjectiveQuestionSchema = new mongoose.Schema({
  questionNum: {
    type: Number,
    required: true
  },
  question: {
    type: String,
    required: true
  }, // The actual question text
  systemPrompt: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SystemPrompt',
    default: null
  }, // Reference to associated system prompt
  folder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Folder",
    default: null,
    required: true
  },
  expectedPoints: {
    type: [String],
    default: undefined, // allows flexibility, not auto-filled
  }, // Optional: guidelines or key expectations for the question
  active: {
    type: Boolean,
    default: true,
    required: true,
  },
}, { timestamps: true });

// Add compound unique index for folder + questionNum
SubjectiveQuestionSchema.index({ folder: 1, questionNum: 1 }, { unique: true });

module.exports = mongoose.model('SubjectiveQuestion', SubjectiveQuestionSchema);
