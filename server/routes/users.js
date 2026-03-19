const express = require('express');
const router = express.Router();
const User = require('../models/User');
const verifyAndCreateUser = require('../middleware/auth');
const LevelResponse = require('../models/LevelResponse');
const SubjectiveResponses = require('../models/SubjectiveResponse');
const Level = require('../models/Level');
const SubjectiveQuestion = require('../models/SubjectiveQuestion');
const MCQQuestion = require('../models/MCQQuestion');
const MCQResponse = require('../models/MCQResponse');
const mongoose = require('mongoose');

// Get current user
router.get('/me', verifyAndCreateUser, (req, res) => {
  const user = req.dbUser.toObject();
  delete user.litellm_api_key;
  delete user.token_logs;

  res.json({
    success: true,
    user,
  });
});

// Get users (optionally filtered by department)
router.get('/all', async (req, res) => {
  try {
    const { departmentId, companyId } = req.query;
    const filter = {};

    if (departmentId) {
      // Interpret "null" or empty string as actual null
      filter.department_id = departmentId === 'null' ? null : departmentId;
    }

    if (companyId) {
      filter.company_id = companyId === 'null' ? null : companyId;
    }

    const users = await User.find(
      filter,
      '_id username email role department_id department_name company_id company_name token_logs createdAt updatedAt'
    );

    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Error fetching users' });
  }
});

// Update user details (progress or profile)
router.put('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId || userId === "undefined") {
      return res.status(400).json({ error: "Invalid User ID provided." });
    }

    const updateFields = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ error: "User not found." });
    }

    res.json({
      success: true,
      message: "User details updated successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("❌ Error updating user:", error);
    res.status(500).json({ error: "Failed to update user details." });
  }
});

// Get detailed user data (progress + MCQResponses + SubjectiveResponses + LevelResponse)
router.get('/:userId/details', async (req, res) => {
  try {
    const { userId } = req.params;
    const { progress, levelResponses, subjectiveResponses, mcqResponses } = req.query;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const response = {
      success: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        department_name: user.department_name,
        company_name: user.company_name,
      },
      totals: {},
    };

    if (progress === 'true') {
      response.user.progress = user.progress || {
        completedQuestions: [],
        completedLevels: [],
        completedMCQs: [],
      };
    }

    // STEP 1: Find eligible folders for this user
    const { company_id, department_id } = user;
    const folderFilter = {
      active: true,
      attachments: {
        $elemMatch: {
          company_id: String(company_id),
          departments: { $elemMatch: { department_id: String(department_id) } },
        },
      }
    };
    const eligibleFolders = await mongoose.model("Folder").find(folderFilter).lean();
    const folderIds = eligibleFolders.map(f => f._id);

    // Totals - Filtered by assigned contents
    const [totalLevels, totalQuestions, totalMCQs] = await Promise.all([
      Level.countDocuments({ folder: { $in: folderIds }, active: true }),
      SubjectiveQuestion.countDocuments({ folder: { $in: folderIds }, active: true }),
      MCQQuestion.countDocuments({ folder: { $in: folderIds }, active: true }),
    ]);
    response.totals = { totalLevels, totalQuestions, totalMCQs };

    // LEVEL RESPONSES grouped
    if (levelResponses === 'true') {
      const levelResponsesData = await mongoose.model('LevelResponse')
        .find({ userId })
        .populate({ path: 'levelId', select: 'active' })
        .sort({ createdAt: -1 })
        .lean();

      const filteredLevels = levelResponsesData;

      const grouped = {};
      for (const r of filteredLevels) {
        const snap = r.levelSnapshot || {};
        const folder = snap.folder || { id: null, name: 'Uncategorized' };
        const folderKey = folder.id ? folder.id.toString() : 'none';

        if (!grouped[folderKey]) grouped[folderKey] = { folder, responses: [] };

        grouped[folderKey].responses.push({
          _id: r._id,
          date: r.createdAt,
          levelId: r.levelId,
          levelNum: snap.levelNum ?? null,
          levelName: snap.levelName ?? null,
          tag: snap.tag ?? null,
          pass: r.assessment?.pass === true,
          score: r.assessment?.totalScore ?? null,
          active: r.levelId?.active !== false,
        });
      }

      response.levelResponsesByFolder = Object.values(grouped);
    }

    // SUBJECTIVE RESPONSES grouped
    if (subjectiveResponses === 'true') {
      const subjectiveResponsesData = await mongoose.model('SubjectiveResponse')
        .find({ userId })
        .populate({ path: 'questionId', select: 'active' })
        .sort({ createdAt: -1 })
        .lean();

      const filteredSubj = subjectiveResponsesData.filter(r => r.questionSnapshot?.folder?.isMaster !== true);

      const grouped = {};
      for (const r of filteredSubj) {
        const snap = r.questionSnapshot || {};
        const folder = snap.folder || { id: null, name: 'Uncategorized' };
        const folderKey = folder.id ? folder.id.toString() : 'none';

        if (!grouped[folderKey]) grouped[folderKey] = { folder, responses: [] };

        grouped[folderKey].responses.push({
          _id: r._id,
          date: r.createdAt,
          questionId: r.questionId,
          questionNum: snap.questionNum ?? null,
          questionText: snap.question ?? snap.text ?? null,
          pass: r.assessment?.pass === true,
          score: r.assessment?.totalScore ?? null,
          active: r.questionId?.active !== false,
        });
      }

      response.subjectiveResponsesByFolder = Object.values(grouped);
    }

    // MCQ RESPONSES
    if (mcqResponses === 'true') {
      const mcqResponsesData = await mongoose.model('MCQResponse')
        .find({ userId })
        .populate({
          path: 'questionId',
          populate: { path: 'diagnosticMetric', select: 'name dimensions' },
          select: 'bloomsLevel active'
        })
        .sort({ createdAt: -1 })
        .lean();

      response.mcqResponses = mcqResponsesData
        .filter(r => r.questionSnapshot?.folder?.isMaster !== true)
        .map((r) => {
          const snap = r.questionSnapshot || {};
          return {
            _id: r._id,
            date: r.createdAt,
            questionNum: snap.questionNum ?? null,
            questionType: snap.questionType ?? null,
            question: snap.question ?? null,
            options: Array.isArray(snap.options) ? snap.options : undefined,
            bloomsLevel: snap.bloomsLevel ?? r.questionId?.bloomsLevel ?? null,
            diagnosticMetric: snap.diagnosticMetric || (r.questionId?.diagnosticMetric ? {
              _id: r.questionId.diagnosticMetric._id,
              name: r.questionId.diagnosticMetric.name,
              dimensions: r.questionId.diagnosticMetric.dimensions
            } : null),
            batchId: r.batchId,
            correct: r.isCorrect === true,
            pass: r.isCorrect === true,
            active: r.questionId?.active !== false,
          };
        });
    }

    // Token logs grouping (BY RESPONSE ID instead of level/question ID)
    const tokenDetails = {
      totalTokens: 0,
      byLevelResponse: {},
      bySubjectiveResponse: {}
    };

    for (const log of user.token_logs || []) {
      // Skip corrupt logs
      if (!log || !log.contentType || !log.responseRef) continue;

      tokenDetails.totalTokens += log.totalTokens || 0;

      const key = log.responseRef.toString();

      const bucket =
        log.contentType === "level"
          ? "byLevelResponse"
          : log.contentType === "subjective"
            ? "bySubjectiveResponse"
            : null;

      if (!bucket) continue;

      // Create bucket if missing
      if (!tokenDetails[bucket][key]) {
        tokenDetails[bucket][key] = {
          responseId: key,
          logs: []
        };
      }

      const item = tokenDetails[bucket][key];

      item.logs.push(log);
    }

    response.tokenUsage = tokenDetails;


    res.json(response);
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all response values (MCQ + Subjective + Game)
router.get("/:userId/responseValues", async (req, res) => {
  try {
    const { userId } = req.params;
    const { latest } = req.query;

    // Fetch only minimal required fields to save bandwidth
    let mcqQuery = { userId };
    let subjQuery = { userId };
    let levelQuery = { userId };

    const [mcqResponsesRaw, subjectiveResponsesRaw, levelResponsesRaw] = await Promise.all([
      MCQResponse.find(mcqQuery)
        .select("isCorrect questionId batchId createdAt questionSnapshot")
        .populate({
          path: "questionId",
          select: "diagnosticMetric active",
          populate: { path: "diagnosticMetric", select: "name dimensions" },
        })
        .sort({ createdAt: -1 })
        .lean(),

      SubjectiveResponses.find(subjQuery)
        .select("assessment.scores questionId createdAt questionSnapshot")
        .populate({ path: 'questionId', select: 'active' })
        .sort({ createdAt: -1 })
        .lean(),

      LevelResponse.find(levelQuery)
        .select("assessment.scores levelId createdAt levelSnapshot")
        .populate({ path: 'levelId', select: 'active' })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    let mcqResponses = mcqResponsesRaw.filter(r => r.questionId?.active !== false && r.questionSnapshot?.folder?.isMaster !== true);
    let subjectiveResponses = subjectiveResponsesRaw.filter(r => r.questionId?.active !== false && r.questionSnapshot?.folder?.isMaster !== true);
    let levelResponses = levelResponsesRaw.filter(r => r.levelId?.active !== false && r.levelSnapshot?.folder?.isMaster !== true);

    // If 'latest' is requested, filter to most recent work
    if (latest === "true") {
      // 1. MCQ: Find the most recent batchId (from filtered data)
      if (mcqResponses.length > 0) {
        const latestBatch = mcqResponses[0].batchId;
        mcqResponses = mcqResponses.filter(r => r.batchId === latestBatch);
      }

      // 2. Subjective: Only take the latest attempt per unique questionId (from filtered data)
      const subjSeen = new Set();
      subjectiveResponses = subjectiveResponses.filter(r => {
        if (subjSeen.has(String(r.questionId))) return false;
        subjSeen.add(String(r.questionId));
        return true;
      });

      // 3. Game: Only take the latest attempt per unique levelId (from filtered data)
      const levelSeen = new Set();
      levelResponses = levelResponses.filter(r => {
        if (levelSeen.has(String(r.levelId))) return false;
        levelSeen.add(String(r.levelId));
        return true;
      });
    }

    // Store per-source results separately
    const metricsBySource = {
      MCQ: {},
      Subjective: {},
      Game: {},
    };

    // --- MCQ: treat correct answers as 1, incorrect as 0 ---
    mcqResponses.forEach((r) => {
      if (r.questionSnapshot?.folder?.isMaster === true) return; // Exclude Master

      const metricName = r.questionId?.diagnosticMetric?.name;
      if (!metricName) return;

      const val = r.isCorrect ? 1 : 0;
      metricsBySource.MCQ[metricName] = metricsBySource.MCQ[metricName] || { total: 0, count: 0 };
      metricsBySource.MCQ[metricName].total += val;
      metricsBySource.MCQ[metricName].count += 1;
    });

    // --- SUBJECTIVE: use assessment.scores ---
    subjectiveResponses.forEach((r) => {
      const scores = r.assessment?.scores || {};
      Object.entries(scores).forEach(([metricName, val]) => {
        metricsBySource.Subjective[metricName] = metricsBySource.Subjective[metricName] || { total: 0, count: 0 };
        metricsBySource.Subjective[metricName].total += val;
        metricsBySource.Subjective[metricName].count += 1;
      });
    });

    // --- GAME: same logic ---
    levelResponses.forEach((r) => {
      const scores = r.assessment?.scores || {};
      Object.entries(scores).forEach(([metricName, val]) => {
        metricsBySource.Game[metricName] = metricsBySource.Game[metricName] || { total: 0, count: 0 };
        metricsBySource.Game[metricName].total += val;
        metricsBySource.Game[metricName].count += 1;
      });
    });

    // Combine all into one array but include source info
    const aggregatedMetrics = [];

    for (const [source, metrics] of Object.entries(metricsBySource)) {
      for (const [metricName, data] of Object.entries(metrics)) {
        const avg = data.count > 0 ? data.total / data.count : 0;
        const cappedAvg = Math.min(avg, 1); // prevent >100%
        const score = Math.min(Number((cappedAvg * 100).toFixed(2)), 100);

        aggregatedMetrics.push({
          metric: metricName,
          average: cappedAvg,
          score,
          count: data.count,
          source,
        });
      }
    }

    res.json({
      success: true,
      userId,
      metrics: aggregatedMetrics,
    });
  } catch (error) {
    console.error("❌ Error fetching response values:", error);
    res.status(500).json({ error: "Failed to fetch response values" });
  }
});

// Get overall score for a user across all assessment types with ranking (within company)
router.get('/:userId/overall-score', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Get MCQ scores - using isCorrect
    const mcqResponses = await MCQResponse.find({ userId }).lean();
    const mcqScores = mcqResponses
      .filter(r => r.isCorrect !== null && r.questionSnapshot?.folder?.isMaster !== true)
      .map(r => r.isCorrect ? 100 : 0);

    // Get Subjective scores - using assessment.totalScore
    const subjectiveResponses = await SubjectiveResponses.find({ userId }).lean();
    const subjectiveScores = subjectiveResponses
      .filter(r => r.assessment?.totalScore !== undefined && r.assessment.totalScore !== null)
      .map(r => r.assessment.totalScore);

    // Get Level scores - using assessment.totalScore
    const levelResponses = await LevelResponse.find({ userId }).lean();
    const levelScores = levelResponses
      .filter(r => r.assessment?.totalScore !== undefined && r.assessment.totalScore !== null)
      .map(r => r.assessment.totalScore);

    // Combine all scores
    const allScores = [...mcqScores, ...subjectiveScores, ...levelScores];

    const overallScore = allScores.length > 0
      ? (allScores.reduce((a, b) => a + b, 0) / allScores.length)
      : 0;

    // Calculate percentage out of 100
    const scorePercentage = Math.round(overallScore);

    // Get all users in the same company for ranking
    const companyId = user.company_id;
    const companyUsers = await User.find({ company_id: companyId }, '_id').lean();
    const userScores = [];

    for (const u of companyUsers) {
      const uMcqResponses = await MCQResponse.find({ userId: u._id }).lean();
      const uMcqScores = uMcqResponses
        .filter(r => r.isCorrect !== null && r.questionSnapshot?.folder?.isMaster !== true)
        .map(r => r.isCorrect ? 100 : 0);

      const uSubjectiveResponses = await SubjectiveResponses.find({ userId: u._id }).lean();
      const uSubjectiveScores = uSubjectiveResponses
        .filter(r => r.assessment?.totalScore !== undefined && r.assessment.totalScore !== null)
        .map(r => r.assessment.totalScore);

      const uLevelResponses = await LevelResponse.find({ userId: u._id }).lean();
      const uLevelScores = uLevelResponses
        .filter(r => r.assessment?.totalScore !== undefined && r.assessment.totalScore !== null)
        .map(r => r.assessment.totalScore);

      const uAllScores = [...uMcqScores, ...uSubjectiveScores, ...uLevelScores];
      const uScore = uAllScores.length > 0
        ? uAllScores.reduce((a, b) => a + b, 0) / uAllScores.length
        : 0;

      userScores.push({
        userId: u._id.toString(),
        score: uScore,
      });
    }

    // Sort by score descending and find rank within company
    const sortedScores = userScores.sort((a, b) => b.score - a.score);
    const rank = sortedScores.findIndex(u => u.userId === userId.toString()) + 1;
    const totalUsersInCompany = sortedScores.length;

    const scoreBreakdown = {
      mcq: {
        count: mcqScores.length,
        average: mcqScores.length > 0 ? (mcqScores.reduce((a, b) => a + b, 0) / mcqScores.length).toFixed(2) : 0,
      },
      subjective: {
        count: subjectiveScores.length,
        average: subjectiveScores.length > 0 ? (subjectiveScores.reduce((a, b) => a + b, 0) / subjectiveScores.length).toFixed(2) : 0,
      },
      level: {
        count: levelScores.length,
        average: levelScores.length > 0 ? (levelScores.reduce((a, b) => a + b, 0) / levelScores.length).toFixed(2) : 0,
      },
    };

    res.json({
      success: true,
      userId,
      companyId,
      overallScore: parseFloat(overallScore.toFixed(2)),
      scorePercentage,
      rank,
      totalUsersInCompany,
      totalAttempts: allScores.length,
      scoreBreakdown,
    });
  } catch (error) {
    console.error('Error fetching overall score:', error);
    res.status(500).json({ error: 'Failed to fetch overall score' });
  }
});

module.exports = router;

