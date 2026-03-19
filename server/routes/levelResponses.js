const mongoose = require('mongoose');
const express = require('express');
const router = express.Router();
const { llmInference } = require('../utils/inferenceUtil');
const User = require('../models/User');
const LevelResponse = require('../models/LevelResponse');
const { prepareSystemPrompt, preparePrevalidationSystemPrompt } = require('../utils/systemPromptUtil');
const { evaluateAssessment } = require('../utils/assessmentUtil');
const decodeValues = require('../middleware/decodeValues');

// Submit level response
router.post('/submit', decodeValues, async (req, res) => {
  try {
    const { userId, levelId, userAnswer, systemPromptId } = req.body;

    if (!userId || !levelId || !userAnswer) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const trimmedAnswer = userAnswer.trim();
    if (!trimmedAnswer.length) {
      return res.status(400).json({ error: 'Answer cannot be empty' });
    }

    // Safe object IDs
    const userObjectId =
      typeof userId === 'string' && userId.match(/^[0-9a-fA-F]{24}$/)
        ? new mongoose.Types.ObjectId(userId)
        : userId;

    const userObjectIdString = userObjectId.toString();

    const levelObjectId =
      typeof levelId === 'string' && levelId.match(/^[0-9a-fA-F]{24}$/)
        ? new mongoose.Types.ObjectId(levelId)
        : levelId;


    // Fetch user role
    const userDoc = await User.findById(userObjectId).select('role').lean();
    const isSuperAdmin = userDoc && userDoc.role === '5up3radm1n';

    const existingAttempts = await LevelResponse.countDocuments({
      userId: userObjectId,
      levelId: levelObjectId,
    });
    const maxAttempts = isSuperAdmin ? Infinity : 5;
    let assessmentResult = {};

    if (!isSuperAdmin && existingAttempts >= maxAttempts) {
      // Force pass BEFORE sending response
      assessmentResult.pass = true;
      assessmentResult.forcedPass = true;

      // Update user progress
      await User.findByIdAndUpdate(userObjectId, {
        $addToSet: { "progress.completedLevels": levelObjectId },
      });

      return res.status(400).json({
        error: `Maximum attempts (${maxAttempts}) reached for this level.`,
        attemptsUsed: existingAttempts,
        maxAttempts: maxAttempts,
        assessment: assessmentResult
      });
    }

    // Retrieve and prepare system prompt
    let systemPrompt = '';
    let prevalidationSystemPrompt = '';
    let allMetrics = [];

    const levelDoc = await mongoose.model("Level").findById(levelId).lean();

    try {
      if (!levelDoc) {
        return res.status(404).json({ error: "Level not found" });
      }
      if (!levelDoc.systemPrompt) {
        return res.status(400).json({ error: "No system prompt attached" });
      }

      const result1 = await prepareSystemPrompt('level', levelId, systemPromptId);
      systemPrompt = result1.systemPrompt;
      allMetrics = result1.allMetrics;

      const result2 = await preparePrevalidationSystemPrompt('level', levelId, systemPromptId);
      prevalidationSystemPrompt = result2.systemPrompt;

      if (!systemPrompt) {
        return res.status(400).json({ error: 'No system prompt attached' });
      }
      if (!prevalidationSystemPrompt) {
        return res.status(400).json({ error: 'No prevalidation system prompt attached' });
      }
    } catch (e) {
      console.warn('Failed to prepare system prompt:', e.message);
      return res.status(400).json({ error: 'Failed to prepare system prompt' });
    }

    // Perform AI inference
    let tokenUsage = null;
    let modelUsed = null;
    let completion = null;
    try {
      const prevalidationCheck = await llmInference(userObjectIdString, prevalidationSystemPrompt, trimmedAnswer);
      const prevalidationText = prevalidationCheck.choices?.[0]?.message?.content?.trim() || '';
      // Extract just the JSON part if it has extra text 
      tokenUsage = prevalidationCheck.usage || null;
      modelUsed = prevalidationCheck.model || null;
      const jsonText = prevalidationText.match(/\{[\s\S]*\}/);
      const parsed = jsonText ? JSON.parse(jsonText[0]) : null;

      if (parsed.status == "fail") {
        isPreValidationFail = true;

        // Normalize structure for DB consistency
        assessmentResult = {
          preValidationFailResponse: parsed.preValidationFailResponse,
          overallRating: "poor",
          scores: {},
          totalScore: 0,
          feedback: parsed.preValidationFailResponse,
          strengths: [],
          improvements: [],
        };

        // Fill all metric keys with 0
        for (const metric of allMetrics) {
          assessmentResult.scores[metric.name] = 0;
        }
      } else {
        completion = await llmInference(userObjectIdString, systemPrompt, trimmedAnswer);
        const responseText = completion.choices?.[0]?.message?.content?.trim() || '';
        tokenUsage = completion.usage || null;
        modelUsed = completion.model || null;
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);

        if (jsonMatch) {
          assessmentResult = JSON.parse(jsonMatch[0]);
          // Detect pre-validation failure (skip grading)
          // Regular scoring path
          if (!assessmentResult.scores || typeof assessmentResult.totalScore !== 'number') {
            throw new Error('Invalid assessment format');
          }

          assessmentResult.totalScore = Object.values(assessmentResult.scores)
            .reduce((sum, val) => sum + (val || 0), 0);

        } else {
          throw new Error('No valid JSON found in AI response');
        }
      }
    } catch (error) {
      return res.status(500).json({
        error: 'Error during AI inference',
        details: error.message,
      });
    }

    // Evaluate pass/fail using centralized utility
    assessmentResult = evaluateAssessment(assessmentResult, allMetrics);

    // Include folder snapshot (if any)
    const folderData = levelDoc.folder
      ? await mongoose.model("Folder").findById(levelDoc.folder).select("name").lean()
      : null;

    const totalLevels = await mongoose.model("Level").countDocuments({ folder: levelDoc.folder });

    const levelSnapshot = {
      levelNum: levelDoc.levelNum,
      levelName: levelDoc.levelName,
      description: levelDoc.description,
      task: levelDoc.task,
      tag: levelDoc.tag,
      image: {
        id: levelDoc.image || null,
      },
      folder: folderData
        ? { id: folderData._id.toString(), name: folderData.name, totalLevelsAtSubmit: totalLevels }
        : { id: null, name: "Uncategorized" },
    };

    const nextAttempt = existingAttempts + 1;
    // Only enforce max attempts for non-super-admins
    const reachedMaxAttempts = !isSuperAdmin && nextAttempt >= maxAttempts;

    // FORCE PASS when max attempts reached (for non-super-admins only)
    if (reachedMaxAttempts) {
      assessmentResult.pass = true;
      assessmentResult.forcedPass = true;
    }

    // Save LevelResponse
    const newLevelResponse = new LevelResponse({
      userId: userObjectId,
      levelId: levelObjectId,
      userAnswer: trimmedAnswer,
      assessment: assessmentResult,
      levelSnapshot,
      attempt: nextAttempt,
    });

    await newLevelResponse.save();

    // Update user progress ONLY if passed
    if (assessmentResult.pass === true || reachedMaxAttempts) {
      await User.findByIdAndUpdate(userObjectId, {
        $addToSet: { "progress.completedLevels": levelObjectId },
      });
    }

    // TOKEN LOGGING
    try {
      await User.findByIdAndUpdate(
        userObjectId,
        {
          $push: {
            token_logs: {
              contentType: "level",
              contentRef: levelObjectId,
              contentModel: "Level",
              responseRef: newLevelResponse._id,

              model: modelUsed || "unknown",
              inputTokens: tokenUsage.prompt_tokens || tokenUsage.input_tokens || 0,
              outputTokens: tokenUsage.completion_tokens || tokenUsage.output_tokens || 0,
              totalTokens: tokenUsage.total_tokens || 0,

              at: new Date()
            }
          }
        }
      );
    } catch (err) {
      console.error("Failed to save token log:", err);
    }

    return res.json({
      success: true,
      assessment: assessmentResult,
      responseId: newLevelResponse._id,
    });

  } catch (error) {
    console.error('Level assessment error:', error);
    res.status(500).json({
      error: 'Failed to assess level response',
      details: error.message,
    });
  }
});

// Get all level responses for a user
router.get('/user/:userId', decodeValues, async (req, res) => {
  try {
    const responses = await LevelResponse.find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(responses);
  } catch (error) {
    console.error('Get user level responses error:', error);
    res.status(500).json({ error: 'Failed to fetch level responses' });
  }
});

// Get a single level response (use frozen snapshot instead of live Level data)
router.get('/:id', decodeValues, async (req, res) => {
  try {
    // Fetch raw document only; do not populate Level
    const response = await LevelResponse.findById(req.params.id).lean();

    if (!response) {
      return res.status(404).json({ error: 'Level response not found' });
    }

    // Build result using stored snapshot to keep historical accuracy
    const result = {
      _id: response._id,
      userId: response.userId,
      levelId: response.levelId,
      userAnswer: response.userAnswer,
      assessment: response.assessment,
      createdAt: response.createdAt,
      updatedAt: response.updatedAt,
      level: response.levelSnapshot
        ? {
          levelNum: response.levelSnapshot.levelNum,
          levelName: response.levelSnapshot.levelName,
          description: response.levelSnapshot.description,
          task: response.levelSnapshot.task,
          tag: response.levelSnapshot.tag,
          image: response.levelSnapshot.image || null
        }
        : null,
    };

    res.json(result);
  } catch (error) {
    console.error('Get level response error:', error);
    res.status(500).json({ error: 'Failed to fetch level response' });
  }
});

router.get('/attempts/:userId/:levelId', decodeValues, async (req, res) => {
  try {
    const { userId, levelId } = req.params;

    // Fetch user to check role
    const userDoc = await require('../models/User').findById(userId).lean();
    const isSuperAdmin = userDoc && userDoc.role && userDoc === '5up3radm1n';

    const used = await LevelResponse.countDocuments({ userId, levelId });

    if (isSuperAdmin) {
      return res.json({
        attemptsUsed: used,
        attemptsLeft: 99999,
        maxAttempts: 99999,
      });
    }

    return res.json({
      attemptsUsed: used,
      attemptsLeft: Math.max(5 - used, 0),
      maxAttempts: 5,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch attempts" });
  }
});

module.exports = router;
