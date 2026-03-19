require('dotenv').config();

module.exports = {
  temperature:  0.0,
  max_tokens: 1000,
  response_format: { type: 'json_object' },
  apiUrl: `${process.env.LITELLM_BASE_URL}/v1/chat/completions`,
  model: process.env.LITELLM_MODEL || "meta-llama-4-maverick-pro",
};
