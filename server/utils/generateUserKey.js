const User = require('../models/User');
const fetch = require("node-fetch");

module.exports = async function generateUserKey(userObjectIdString, MAX_BUDGET, LITELLM_BASE_URL, LITELLM_API_KEY, force = false) {
    try {
        if (!userObjectIdString) {
            throw new Error("userObjectIdString is required");
        }

        // Find user
        let user = await User.findOne({ _id: userObjectIdString });
        if (!user) {
            throw new Error("User not found");
        }

        // Return existing key if present and not forcing regeneration
        if (user.litellm_api_key && !force) return user.litellm_api_key;

        // Generate new key
        const payload = {
            user_id: userObjectIdString,
            max_budget: MAX_BUDGET
        };

        const fetchRes = await fetch(`${LITELLM_BASE_URL}/key/generate`, {
            method: "POST",
            headers: {
                "api-key": LITELLM_API_KEY,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await fetchRes.json();

        if (!data.key) {
            throw new Error("Key not returned from LiteLLM service");
        }

        // Save key
        user.litellm_api_key = data.key;
        await user.save();

        return data.key;
    } catch (err) {
        console.error("❌ Error generating key:", err);
        throw err;
    }
};
