const mongoose = require('mongoose');
const express = require('express');
const router = express.Router();
const SubjectiveResponse = require('../models/SubjectiveResponse');
const { llmInference } = require('../utils/inferenceUtil');
const User = require('../models/User');
const { prepareSystemPrompt, preparePrevalidationSystemPrompt } = require('../utils/systemPromptUtil');
const { evaluateAssessment } = require('../utils/assessmentUtil');
const decodeValues = require('../middleware/decodeValues');

// Submit answer for assessment
router.post('/submit', decodeValues, async (req, res) => {
  try {
    const { userId, questionId, userAnswer, systemPromptId } = req.body;

    if (!userId || !questionId || !userAnswer) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const trimmedAnswer = userAnswer.trim();
    if (!trimmedAnswer.length) {
      return res.status(400).json({ error: 'Answer cannot be empty' });
    }

    const userObjectId =
      typeof userId === 'string' && userId.match(/^[0-9a-fA-F]{24}$/)
        ? new mongoose.Types.ObjectId(userId)
        : userId;

    const userObjectIdString = userObjectId.toString();

    const questionObjectId =
      typeof questionId === 'string' && questionId.match(/^[0-9a-fA-F]{24}$/)
        ? new mongoose.Types.ObjectId(questionId)
        : questionId;

    // Fetch user role
    const userDoc = await User.findById(userObjectId).select('role').lean();
    const isSuperAdmin = userDoc && userDoc.role === '5up3radm1n';

    const existingAttempts = await SubjectiveResponse.countDocuments({
      userId: userObjectId,
      questionId: questionObjectId,
    });

    const maxAttempts = isSuperAdmin ? Infinity : 5;

    if (!isSuperAdmin && existingAttempts >= maxAttempts) {
      return res.status(400).json({
        error: `Maximum attempts (${maxAttempts}) reached for this question.`,
        attemptsUsed: existingAttempts,
        maxAttempts: maxAttempts,
      });
    }

    // Prepare system prompt and metrics
    let systemPrompt = '';
    let prevalidationSystemPrompt = '';
    let allMetrics = [];

    try {
      const questionDoc = await mongoose
        .model('SubjectiveQuestion')
        .findById(questionId)
        .select('systemPrompt');

      if (!questionDoc || !questionDoc.systemPrompt) {
        return res.status(400).json({ error: 'No system prompt attached' });
      }

      const result1 = await prepareSystemPrompt('subjective', questionId, systemPromptId);

      systemPrompt = result1.systemPrompt;
      allMetrics = result1.allMetrics;

      const result2 = await preparePrevalidationSystemPrompt('subjective', questionId, systemPromptId);
      prevalidationSystemPrompt = result2.systemPrompt;

      if (!systemPrompt) {
        return res.status(400).json({ error: 'No system prompt attached' });
      }
      if (!prevalidationSystemPrompt) {
        return res.status(400).json({ error: 'No prevalidation system prompt attached' });
      }
    } catch (e) {
      console.error('Error preparing system prompt:', e);
      return res.status(400).json({ error: 'Failed to prepare system prompt' });
    }

    // Run AI evaluation
    let assessmentResult = {};
    let isScenarioFail = false;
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
        isScenarioFail = true;

        // Normalize assessment object for DB consistency
        assessmentResult = {
          preValidationFailResponse: parsed.preValidationFailResponse,
          overallRating: "poor",
          scores: {},
          totalScore: 0,
          feedback: parsed.preValidationFailResponse,
          strengths: [],
          improvements: [],
        };

        // Fill all metric keys with 0s so schema stays uniform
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
      console.error('AI inference error:', error);
      return res.status(500).json({
        error: 'Error during AI inference',
        details: error.message,
      });
    }

    // If not a fail scenario, continue with normal evaluation
    if (!isScenarioFail) {
      assessmentResult = evaluateAssessment(assessmentResult, allMetrics);
    }

    // Build question snapshot
    let questionSnapshot = {
      questionNum: null,
      question: null,
      folder: { id: null, name: 'Uncategorized', totalQuestionsAtSubmit: 1 },
    };

    try {
      const questionDoc = await mongoose
        .model('SubjectiveQuestion')
        .findById(questionId)
        .select('questionNum question folder')
        .lean();

      if (questionDoc) {
        questionSnapshot.questionNum = questionDoc.questionNum;
        questionSnapshot.question = questionDoc.question;

        if (questionDoc.folder) {
          const folderDoc = await mongoose
            .model('Folder')
            .findById(questionDoc.folder)
            .select('name isMaster')
            .lean();

          if (folderDoc) {
            const totalQuestions = await mongoose
              .model('SubjectiveQuestion')
              .countDocuments({ folder: folderDoc._id });

            questionSnapshot.folder = {
              id: folderDoc._id,
              name: folderDoc.name,
              totalQuestionsAtSubmit: totalQuestions,
              isMaster: folderDoc.isMaster,
            };
          }
        }
      }
    } catch (e) {
      console.warn('Failed to fetch question snapshot:', e.message);
    }

    const nextAttempt = existingAttempts + 1;

    // Save subjective response
    const newSubjectiveResponse = new SubjectiveResponse({
      userId: userObjectId,
      questionId: questionObjectId,
      userAnswer: trimmedAnswer,
      assessment: assessmentResult,
      questionSnapshot,
      attempt: nextAttempt,
    });

    await newSubjectiveResponse.save();

    // Update progress if passed
    if (assessmentResult.pass === true) {
      await User.findByIdAndUpdate(userObjectId, {
        $addToSet: { 'progress.completedQuestions': questionObjectId },
      });
    }

    // TOKEN LOGGING
    try {
      await User.findByIdAndUpdate(
        userObjectId,
        {
          $push: {
            token_logs: {
              contentType: "subjective",
              contentRef: questionObjectId,
              contentModel: "SubjectiveQuestion",
              responseRef: newSubjectiveResponse._id,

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
      responseId: newSubjectiveResponse._id,
    });

  } catch (error) {
    console.error('Subjective assessment error:', error);
    res.status(500).json({
      error: 'Failed to assess subjective response',
      details: error.message,
    });
  }
});

// Get user's assessment history
router.get('/user/:userId', decodeValues, async (req, res) => {
  try {
    const assessments = await SubjectiveResponse.find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(assessments);
  } catch (error) {
    console.error('Get user assessments error:', error);
    res.status(500).json({ error: 'Failed to fetch assessments' });
  }
});

// Get a single subjective response
router.get('/:id', decodeValues, async (req, res) => {
  try {
    const response = await SubjectiveResponse.findById(req.params.id).lean();

    if (!response) {
      return res.status(404).json({ error: 'Subjective response not found' });
    }

    const result = {
      _id: response._id,
      userId: response.userId,
      questionId: response.questionId,
      userAnswer: response.userAnswer,
      assessment: response.assessment,
      createdAt: response.createdAt,
      updatedAt: response.updatedAt,
      questionSnapshot: response.questionSnapshot || null,
    };

    res.json(result);
  } catch (error) {
    console.error('Get subjective response error:', error);
    res.status(500).json({ error: 'Failed to fetch subjective response' });
  }
});

// Get attempts used for a specific question by a specific user
router.get('/attempts/:userId/:questionId', decodeValues, async (req, res) => {
  try {
    const { userId, questionId } = req.params;

    if (!userId || !questionId) {
      return res.status(400).json({ error: "Missing userId or questionId" });
    }

    const userObjectId =
      typeof userId === 'string' && userId.match(/^[0-9a-fA-F]{24}$/)
        ? new mongoose.Types.ObjectId(userId)
        : userId;

    const questionObjectId =
      typeof questionId === 'string' && questionId.match(/^[0-9a-fA-F]{24}$/)
        ? new mongoose.Types.ObjectId(questionId)
        : questionId;

    // get maxAttempts from question
    const questionDoc = await mongoose
      .model("SubjectiveQuestion")
      .findById(questionObjectId)
      .select("maxAttempts");

    if (!questionDoc) {
      return res.status(404).json({ error: "Question not found" });
    }

    // check user role
    const userDoc = await mongoose.model('User').findById(userObjectId).select('role').lean();
    const isSuperAdmin = userDoc && userDoc.role && userDoc.role === '5up3radm1n';

    const maxAttempts = questionDoc.maxAttempts || 5;

    // count user attempts from responses
    const attemptsUsed = await SubjectiveResponse.countDocuments({
      userId: userObjectId,
      questionId: questionObjectId,
    });

    if (isSuperAdmin) {
      return res.json({
        success: true,
        attemptsUsed,
        maxAttempts: 99999,
        attemptsLeft: 99999,
      });
    }

    const attemptsLeft = Math.max(0, maxAttempts - attemptsUsed);

    return res.json({
      success: true,
      attemptsUsed,
      maxAttempts,
      attemptsLeft,
    });

  } catch (error) {
    console.error("Error fetching attempts:", error);
    res.status(500).json({ error: "Failed to fetch attempts" });
  }
});

module.exports = router;