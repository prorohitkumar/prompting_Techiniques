// Normalize string safely for matching
const normalize = (str = "") =>
    str.toLowerCase().trim().replace(/[^a-z0-9]/g, ""); // remove spaces/symbols

/**
 * Evaluate an AI assessment result dynamically based on metrics.
 * - Fails IMMEDIATELY if any required metric has score !== 1.
 * - Uses normalized key matching to handle inconsistent names.
 */
function evaluateAssessment(assessmentResult, allMetrics = []) {
    const scoresObj = assessmentResult.scores || {};

    // // Normalize and cap each score between 0 and 1
    const scoreMap = Object.entries(scoresObj).reduce((acc, [k, v]) => {
        let numericScore = Number(v) || 0;

        // Cap values strictly between 0 and 1
        if (numericScore > 1) numericScore = 1;
        if (numericScore < 0) numericScore = 0;

        acc[normalize(k)] = numericScore;
        return acc;
    }, {});

    // Total score = sum of all capped metric scores
    const totalScore = Object.values(scoreMap).reduce((sum, val) => sum + val, 0);

    assessmentResult.totalScore = totalScore;

    // Identify required metrics
    const requiredMetrics = allMetrics.filter((m) => m.category === "required");

    // IMMEDIATE FAIL if any required metric != 1
    for (const metric of requiredMetrics) {
        const key = normalize(metric.name);
        const score = scoreMap[key];
        if (score !== 1) {
            assessmentResult.pass = false;
            assessmentResult.failedMetric = metric.name; // optional for debugging/UI
            return assessmentResult;
        }
    }

    // Count non-required metrics that have score >= 1
    const nonRequiredMetrics = allMetrics.filter((m) => m.category !== "required");
    const nonRequiredScore = nonRequiredMetrics.reduce((count, metric) => {
        const key = normalize(metric.name);
        if ((scoreMap[key] || 0) >= 1) return count + 1;
        return count;
    }, 0);

    // Pass if at least half of non-required metrics are scored
    const minNonRequired = Math.ceil(nonRequiredMetrics.length / 2);
    assessmentResult.pass = nonRequiredScore >= minNonRequired;


    return assessmentResult;
}

module.exports = { evaluateAssessment };
