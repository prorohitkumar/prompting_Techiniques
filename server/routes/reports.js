const express = require("express");
const router = express.Router();
const User = require("../models/User");
const MCQResponse = require("../models/MCQResponse");
const SubjectiveResponse = require("../models/SubjectiveResponse");
const LevelResponse = require("../models/LevelResponse");
const { llmInference } = require("../utils/inferenceUtil");
const decodeValues = require("../middleware/decodeValues");

// Unified system prompt for all assessments
const generateUnifiedReportPrompt = () => {
    return `You are an expert educational analyst specializing in comprehensive performance assessment across Multiple Choice, Subjective, and Game-based learning.

Analyze the provided performance data for all three assessment types and generate a unified structured report in JSON format with the following structure:

{
  "mcq": {
    "performanceSummary": "Overall accuracy and key metrics",
    "strengths": ["strength 1", "strength 2"],
    "challenges": ["challenge 1", "challenge 2"],
    "improvementAreas": ["area 1", "area 2"],
    "keyInsights": "Notable patterns and observations"
  },
  "subjective": {
    "performanceSummary": "Overall quality and score metrics",
    "strengths": ["strength 1", "strength 2"],
    "qualityAssessment": "Assessment of response depth and clarity",
    "improvementAreas": ["area 1", "area 2"],
    "learningProgress": "Key achievements and progress areas"
  },
  "game": {
    "performanceSummary": "Progression summary and level completion (total passed score)",
    "strengths": ["strength 1", "strength 2"],
    "challenges": ["challenge 1", "challenge 2"],
    "skillDevelopment": "Areas showing improvement and growth",
    "recommendations": ["recommendation 1", "recommendation 2"]
  },
  "overallAnalysis": {
    "summary": "Cross-assessment performance summary",
    "strengths": ["overall strength 1", "overall strength 2"],
    "developmentAreas": ["area 1", "area 2"],
    "nextSteps": ["recommended action 1", "recommended action 2"]
  }
}

Ensure all responses are concise, actionable, and based on the provided data. Use bullet points in array format.`;
};

// Get and generate performance report for a user
router.post("/generate", decodeValues, async (req, res) => {
    try {
        const { userId, latest } = req.body;

        if (!userId) {
            return res.status(400).json({ error: "userId is required" });
        }

        // Fetch user details
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Fetch attempts - sorted by date desc
        const [mcqResponsesRaw, subjectiveResponsesRaw, levelResponsesRaw] = await Promise.all([
            MCQResponse.find({ userId })
                .populate({ path: 'questionId', select: 'active' })
                .sort({ createdAt: -1 })
                .lean(),
            SubjectiveResponse.find({ userId })
                .populate({ path: 'questionId', select: 'active' })
                .sort({ createdAt: -1 })
                .lean(),
            LevelResponse.find({ userId })
                .populate({ path: 'levelId', select: 'active' })
                .sort({ createdAt: -1 })
                .lean(),
        ]);

        let mcqResponses = mcqResponsesRaw.filter(r => r.questionSnapshot?.folder?.isMaster !== true);
        let subjectiveResponses = subjectiveResponsesRaw.filter(r => r.questionSnapshot?.folder?.isMaster !== true);
        let levelResponses = levelResponsesRaw;

        // Filter to latest if requested
        if (latest === true || latest === "true") {
            // MCQ Latest Batch
            if (mcqResponses.length > 0) {
                const latestBatchId = mcqResponses[0].batchId;
                mcqResponses = mcqResponses.filter(r => r.batchId === latestBatchId && r.questionId?.active !== false);
            }
            // Subjective Latest attempt per question
            const seenSubj = new Set();
            subjectiveResponses = subjectiveResponses.filter(r => {
                if (r.questionId?.active === false) return false;
                if (seenSubj.has(String(r.questionId))) return false;
                seenSubj.add(String(r.questionId));
                return true;
            });
            // Game Latest attempt per level
            const seenLevel = new Set();
            levelResponses = levelResponses.filter(r => {
                if (r.levelId?.active === false) return false;
                if (seenLevel.has(String(r.levelId))) return false;
                seenLevel.add(String(r.levelId));
                return true;
            });
        }

        // Prepare simple stats from filtered data
        const mcqStats = {
            totalAttempts: mcqResponses.length,
            correctAnswers: mcqResponses.filter(r => r.isCorrect).length,
            incorrectAnswers: mcqResponses.filter(r => !r.isCorrect).length,
            accuracy: mcqResponses.length > 0 ? ((mcqResponses.filter(r => r.isCorrect).length / mcqResponses.length) * 100).toFixed(2) : 0,
            data: mcqResponses,
        };

        const subjectiveStats = {
            totalAttempts: subjectiveResponses.length,
            totalScore: subjectiveResponses.reduce((sum, r) => sum + (r.assessment?.totalScore || 0), 0),
            passedCount: subjectiveResponses.filter(r => r.assessment?.pass === true).length,
            passedScore: subjectiveResponses.filter(r => r.assessment?.pass === true).reduce((sum, r) => sum + (r.assessment?.totalScore || 0), 0),
            data: subjectiveResponses,
        };

        const gameStats = {
            totalAttempts: levelResponses.length,
            totalScore: levelResponses.reduce((sum, r) => sum + (r.assessment?.totalScore || 0), 0),
            passedCount: levelResponses.filter(r => r.assessment?.pass === true).length,
            passedScore: levelResponses.filter(r => r.assessment?.pass === true).reduce((sum, r) => sum + (r.assessment?.totalScore || 0), 0),
            data: levelResponses,
        };

        // Generate unified LLM report
        let unifiedReport = null;
        let parsedReport = null;

        // Only call LLM if there's at least one assessment with data
        if (mcqResponses.length > 0 || subjectiveResponses.length > 0 || levelResponses.length > 0) {
            const unifiedPrompt = `${generateUnifiedReportPrompt()}

PERFORMANCE DATA:

MCQ Assessment:
${JSON.stringify(mcqStats, null, 2)}

Subjective Assessment:
${JSON.stringify(subjectiveStats, null, 2)}

Game Assessment:
${JSON.stringify(gameStats, null, 2)}`;
            try {
                const reportResult = await llmInference(
                    userId,
                    unifiedPrompt,
                    "Analyze this performance data and provide comprehensive assessment report"
                );
                unifiedReport = reportResult.choices[0].message.content;

                // Try to parse JSON from the response
                try {
                    // Extract JSON from the response (in case there's extra text)
                    const jsonMatch = unifiedReport.match(/\{[\s\S]*\}/);
                    if (jsonMatch) {
                        parsedReport = JSON.parse(jsonMatch[0]);
                    }
                } catch (jsonErr) {
                    console.warn("Could not parse JSON response:", jsonErr);
                    // Keep unifiedReport as string fallback
                }
            } catch (err) {
                console.error("Error generating unified report:", err);
                unifiedReport = "Unable to generate detailed report at this time.";
            }
        }

        res.json({
            success: true,
            user: {
                username: user.username,
                email: user.email,
                id: user._id,
            },
            report: parsedReport || { rawText: unifiedReport },
            stats: {
                mcq: {
                    totalAttempts: mcqStats.totalAttempts,
                    correctAnswers: mcqStats.correctAnswers,
                    incorrectAnswers: mcqStats.incorrectAnswers,
                    accuracy: mcqStats.accuracy,
                },
                subjective: {
                    totalAttempts: subjectiveStats.totalAttempts,
                    totalScore: subjectiveStats.totalScore,
                    passedScore: subjectiveStats.passedScore,
                    passedCount: subjectiveStats.passedCount,
                },
                game: {
                    totalAttempts: gameStats.totalAttempts,
                    totalScore: gameStats.totalScore,
                    passedScore: gameStats.passedScore,
                    passedCount: gameStats.passedCount,
                },
            },
            // Include detailed response data for display
            mcqResponses: mcqResponses,
            subjectiveResponses: subjectiveResponses,
            levelResponses: levelResponses,
        });
    } catch (error) {
        console.error("Error generating report:", error);
        res.status(500).json({ error: "Error generating report" });
    }
});

module.exports = router;
