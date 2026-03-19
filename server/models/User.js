const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  user_id: {
    type: String,
    unique: true,
    required: true,
  },

  username: String,
  email: { type: String, unique: true, default: null },
  name: String,

  company_id: { type: String, required: true },
  company_name: { type: String, required: true },

  department_id: { type: String, required: true },
  department_name: { type: String, required: true },

  org_id: { type: String, required: true },

  role: {
    type: String,
    enum: ['user', 'admin', '5up3radm1n'],
    default: 'user',
  },

  progress: {
    completedMCQs: { type: [String], default: [] },
    completedQuestions: { type: [String], default: [] },
    completedLevels: { type: [String], default: [] },
  },

  // User-specific API key
  litellm_api_key: { type: String, default: null },

  token_logs: [
    {
      contentType: {
        type: String,
        enum: ["subjective", "level"],
        required: true
      },
      contentRef: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        refPath: "token_logs.contentModel"
      },
      contentModel: {
        type: String,
        required: true,
        enum: ["SubjectiveQuestion", "Level"]
      },
      responseRef: mongoose.Schema.Types.ObjectId,

      model: String,
      inputTokens: { type: Number, default: 0 },
      outputTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },

      at: { type: Date, default: Date.now }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
