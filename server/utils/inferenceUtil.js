const fetch = require("node-fetch");
const llmConfig = require("../config/llmConfig");
const generateUserKey = require("./generateUserKey");

// Retry helper with exponential backoff
async function retryOperation(operation, maxRetries = 3, delay = 2000) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt === maxRetries) throw error;
      console.warn(`Attempt ${attempt} failed. Retrying in ${delay / 1000}s...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      delay *= 2;
    }
  }
}

async function llmInference(userObjectIdString, systemPrompt, userAnswer) {
  const model = llmConfig.model || "groq-oss-120b-pro";
  const temperature = llmConfig.temperature;
  const max_tokens = llmConfig.max_tokens;
  const apiUrl = llmConfig.apiUrl;
  const response_format = llmConfig.response_format;

  // Get existing key or generate if missing
  let apiKey = await generateUserKey(
    userObjectIdString,
    process.env.MAX_BUDGET,
    process.env.LITELLM_BASE_URL,
    process.env.LITELLM_API_KEY
  );

  if (!apiKey) {
    throw new Error("Missing LLM API key");
  }

  const payload = {
    model,
    messages: [
      {
        "role": "system",
        "content": `${systemPrompt}`
      },
      {
        "role": "user",
        "content": `Below provided is the user's response:\n${userAnswer}`
      }
    ],
    max_tokens,
    stream: false,
    temperature,
    response_format
  };

  const headers = {
    "Authorization": `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };

  return retryOperation(async () => {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    // If key invalid, regenerate and retry once
    if (!response.ok) {
      const errorText = await response.text();
      console.error("LLM Inference Error Response:", errorText);

      if (response.status === 401 && errorText.includes("token_not_found_in_db")) {
        console.log("⚠️ LLM key invalid. Force regenerating a new key...");

        // Force generate a new key
        apiKey = await generateUserKey(
          userObjectIdString,
          process.env.MAX_BUDGET,
          process.env.LITELLM_BASE_URL,
          process.env.LITELLM_API_KEY,
          true // force regeneration
        );
        headers["Authorization"] = `Bearer ${apiKey}`;

        // Retry request with new key
        response = await fetch(apiUrl, { method: "POST", headers, body: JSON.stringify(payload) });

        if (!response.ok) {
          const retryError = await response.text();
          throw new Error(`${response.status} ${retryError}`);
        }
      } else {
        throw new Error(`${response.status} ${errorText}`);
      }
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    const tokenUsage = data.usage;
    const modelUsed = data.model;

    return {
      choices: [{ message: { content } }],
      usage: tokenUsage,
      model: modelUsed,
    };
  });
}

module.exports = { llmInference };
