/**
 * Dynamically builds a standardized LLM response instruction block
 * based on the provided evaluation metrics.
 *
 * @param {Array} metrics - List of EvaluationMetric documents from MongoDB.
 * @returns {string} - Formatted system prompt appendix.
 */
function systemPromptTail(metrics = []) {
  if (!metrics.length) return '';

  // Build dynamic scores object template
  const scoreTemplate = metrics
    .map(m => `    "${m.name.toLowerCase()}": 0`)
    .join(',\n');

  // Determine rating scale dynamically
  const totalMax = metrics.length;
  const goodThreshold = totalMax;
  const avgThreshold = Math.ceil(totalMax * 0.7);
  const poorThreshold = Math.floor(totalMax * 0.4);

  // Build final text
  return `
STRICT GRADING AND OUTPUT RULES — ABSOLUTELY MANDATORY

Your entire output MUST be one JSON object in the exact structure below — no additional text, commentary, or explanation before or after it:

{
  "overallRating": "poor|average|good",
  "scores": {
${scoreTemplate}
  },
  "totalScore": 0,
  "feedback": "Encouraging feedback focusing on what you did well and gentle suggestions for improvement",
  "strengths": ["Specific positive aspects"],
  "improvements": ["Gentle, constructive suggestions for enhancement"]
}

All field names, structure, and capitalization must match exactly.  
Do not include any extra keys, punctuation, markdown, or text outside this JSON.

EVALUATION LOGIC AND RATING GUIDELINES (total score out of ${totalMax}):

- Poor: 0–${poorThreshold} points  
- Average: ${poorThreshold + 1}–${avgThreshold} points  
- Good: ${avgThreshold + 1}–${goodThreshold} points

EVALUATION PRINCIPLES:
- Be objective and consistent when assigning scores based on the given metrics.
- Focus on clarity, relevance, and alignment with the question.
- Be fair, encouraging, and constructive.
- Reward genuine understanding, thoughtful effort, and creativity.
- Write "feedback", "strengths", and "improvements" as clear, professional sentences suitable for direct display in a learning interface.

If your answer cannot be graded under these rules, do not return partial or mixed output — instead, return only the preValidationFailResponse JSON.
`;
}

module.exports = { systemPromptTail };
