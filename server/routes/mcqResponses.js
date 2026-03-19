const mongoose = require('mongoose');
const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const User = require("../models/User");
const MCQResponse = require("../models/MCQResponse");
const MCQQuestion = require("../models/MCQQuestion");
const Folder = require("../models/Folder");
const decodeValues = require("../middleware/decodeValues");

const normalize = (arr) => (arr || []).map(Number).sort((a, b) => a - b);

// Bulk submit single or multiple MCQ responses as a batch
router.post("/submit", decodeValues, async (req, res) => {
  try {
    const { userId, responses, questionOrder } = req.body;
    if (!userId) return res.status(400).json({ error: "Missing userId." });

    if (!Array.isArray(responses) || responses.length === 0)
      return res.status(400).json({ error: "No responses provided." });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: "User not found." });

    const { company_id, department_id } = user;

    // STEP 1: Find folders that belong to this company/department and are NOT Master Folders
    const folderFilter = {
      active: true,
      isMaster: { $ne: true },
      attachments: {
        $elemMatch: {
          company_id: String(company_id),
          departments: { $elemMatch: { department_id: String(department_id) } },
        },
      }
    };

    const eligibleFolders = await Folder.find(folderFilter).select("_id").lean();
    const folderIds = eligibleFolders.map(f => f._id);

    // Fetch only active questions in those folders
    const activeQuestions = await MCQQuestion.find({
      active: true,
      folder: { $in: folderIds }
    }).populate({
      path: "folder",
      select: "name active isMaster",
    }).populate({
      path: "diagnosticMetric",
      select: "name dimensions",
    });

    const batchId = uuidv4();

    const answeredMap = new Map(
      responses.map((r) => [String(r.questionId), {
        selected: normalize(r.selectedOptions),
        optionOrder: r.optionOrder
      }])
    );
    
    // Track order if provided
    const orderMap = Array.isArray(questionOrder)
      ? new Map(questionOrder.map((id, index) => [String(id), index]))
      : new Map();

    for (const question of activeQuestions) {
      const respData = answeredMap.get(String(question._id)) || {};
      const selectedOptionsOriginal = respData.selected || [];
      const optionOrder = respData.optionOrder;
      
      const correctOriginal = normalize(question.correctAnswers);
      const isCorrect =
        selectedOptionsOriginal.length > 0 &&
        correctOriginal.length === selectedOptionsOriginal.length &&
        correctOriginal.every((v, i) => v === selectedOptionsOriginal[i]);

      let snapshotOptions = question.options;
      let snapshotCorrect = question.correctAnswers;
      let snapshotSelected = selectedOptionsOriginal;

      // If optionOrder is provided (shuffled), reconstruct snapshot to match user view
      if (Array.isArray(optionOrder) && question.options && optionOrder.length === question.options.length) {
        // Map original index -> new index in shuffled order
        const originalToNew = new Map();
        optionOrder.forEach((origIdx, newIdx) => {
          originalToNew.set(Number(origIdx), newIdx);
        });

        snapshotOptions = optionOrder.map(origIdx => question.options[origIdx]);
        snapshotCorrect = question.correctAnswers.map(idx => originalToNew.get(Number(idx))).sort((a, b) => a - b);
        snapshotSelected = selectedOptionsOriginal.map(idx => originalToNew.get(Number(idx))).sort((a, b) => a - b);
      }

      const questionSnapshot = {
        questionNum: question.questionNum,
        questionText: question.question,
        options: snapshotOptions,
        correctAnswers: snapshotCorrect,
        rationale: question.rationale,
        questionType: question.questionType,
        diagnosticMetric: {
          _id: question.diagnosticMetric?._id,
          name: question.diagnosticMetric?.name,
          dimensions: question.diagnosticMetric?.dimensions,
        },
        bloomsLevel: question.bloomsLevel,
        folder: {
          _id: question.folder?._id,
          name: question.folder?.name,
          isMaster: question.folder?.isMaster,
        },
      };

      // Use index from questionOrder if available, else fallback to 999
      const shuffleOrder = orderMap.has(String(question._id))
        ? orderMap.get(String(question._id))
        : 999;

      await MCQResponse.create({
        userId,
        questionId: question._id,
        selectedOptions: snapshotSelected,
        isCorrect: selectedOptionsOriginal.length > 0 ? isCorrect : null,
        batchId,
        questionSnapshot,
        shuffleOrder,
      });

      if (isCorrect) {
        await User.findByIdAndUpdate(
          userId,
          { $addToSet: { "progress.completedMCQs": question._id } },
          { new: true }
        );
      }
    }

    res.json({ success: true, batchId });
  } catch (error) {
    console.error("Error submitting MCQs:", error);
    res.status(500).json({ error: "Failed to submit MCQ answers." });
  }
});

// Get all category summaries for a batch
router.get("/batch/:batchId/categories", decodeValues, async (req, res) => {
  try {
    const { batchId } = req.params;
    const { userId } = req.query;

    const query = { batchId };
    if (userId) query.userId = userId;

    const responses = await MCQResponse.find(query);

    if (!responses.length)
      return res.status(404).json({ error: "No responses found for this batch." });

    // Build category stats
    const categoryMap = {};
    for (const r of responses) {
      const cat = r.questionSnapshot.folder || {};
      if (cat.isMaster === true) continue; // Exclude Master

      const catId = String(cat._id || "unknown");
      const catName = cat.name || "Uncategorized";

      if (!categoryMap[catId]) {
        categoryMap[catId] = {
          _id: catId,
          name: catName,
          total: 0,
          attempted: 0,
          correct: 0,
        };
      }

      categoryMap[catId].total++;
      if (r.selectedOptions?.length) categoryMap[catId].attempted++;
      if (r.isCorrect) categoryMap[catId].correct++;
    }

    const categories = Object.values(categoryMap).map((c) => ({
      ...c,
      score: c.total ? Math.round((c.correct / c.total) * 100) : 0,
    }));

    // Compute overall score across all categories
    const totalQuestions = categories.reduce((sum, c) => sum + c.total, 0);
    const totalCorrect = categories.reduce((sum, c) => sum + c.correct, 0);
    const overallScore =
      totalQuestions > 0
        ? Math.round((totalCorrect / totalQuestions) * 100)
        : 0;

    // Return with overall score
    res.json({ success: true, batchId, overallScore, categories });
  } catch (error) {
    console.error("Error fetching batch categories:", error);
    res.status(500).json({ error: "Failed to fetch category list." });
  }
});

// Get all responses for a batch (optionally filtered by category)
router.get("/batch/:batchId", decodeValues, async (req, res) => {
  try {
    const { batchId } = req.params;
    const { userId, categoryId } = req.query; // folderId → categoryId

    const query = { batchId };
    if (userId) query.userId = userId;
    if (categoryId) query["questionSnapshot.folder._id"] = categoryId;

    const responses = await MCQResponse.find(query)
      .populate({
        path: "questionId",
        select: "bloomsLevel diagnosticMetric",
        populate: { path: "diagnosticMetric", select: "name dimensions" }
      })
      .sort({
        shuffleOrder: 1,
        "questionSnapshot.folder.name": 1,
        "questionSnapshot.questionNum": 1,
      });

    if (!responses.length)
      return res
        .status(404)
        .json({ error: "No responses found for this batch." });

    const total = responses.length;
    const correct = responses.filter((r) => r.isCorrect === true).length;
    const attempted = responses.filter(
      (r) => Array.isArray(r.selectedOptions) && r.selectedOptions.length > 0
    ).length;

    res.json({
      success: true,
      batchId,
      total,
      attempted,
      correct,
      results: responses.map((r) => {
        const snap = r.questionSnapshot || {};
        return {
          questionId: r.questionId?._id || r.questionId,
          selectedOptions: r.selectedOptions,
          isCorrect: r.isCorrect,
          category: snap.folder, // renamed
          bloomsLevel: snap.bloomsLevel || r.questionId?.bloomsLevel,
          diagnosticMetric: snap.diagnosticMetric || r.questionId?.diagnosticMetric,
          ...snap,
        };
      }),
    });
  } catch (error) {
    console.error("Error fetching batch responses:", error);
    res.status(500).json({ error: "Failed to fetch responses." });
  }
});

// Retrieve all batches for a user
router.get("/batch", decodeValues, async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ error: "Missing userId parameter." });
    }

    const batches = await MCQResponse.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: "$batchId",
          totalQuestions: { $sum: 1 },
          correctCount: {
            $sum: { $cond: [{ $eq: ["$isCorrect", true] }, 1, 0] },
          },
          latestResponse: { $max: "$createdAt" },
          categories: {
            $addToSet: {
              folderId: "$questionSnapshot.folder._id",
              name: "$questionSnapshot.folder.name",
            },
          },
        },
      },
      { $sort: { latestResponse: -1 } },
    ]);

    res.json({
      success: true,
      userId,
      totalBatches: batches.length,
      batches: batches.map((b) => ({
        batchId: b._id,
        totalQuestions: b.totalQuestions,
        scorePercent:
          b.totalQuestions > 0
            ? Math.round((b.correctCount / b.totalQuestions) * 100)
            : 0,
        date: b.latestResponse,
        categories: b.categories
          .filter((c) => c?.name)
          .map((c) => c.name)
          .sort(),
      })),
    });
  } catch (error) {
    console.error("Error fetching batch list:", error);
    res.status(500).json({ error: "Failed to fetch user batches." });
  }
});

// Get all responses by user
router.get("/user/:userId", decodeValues, async (req, res) => {
  try {
    const responses = await MCQResponse.find({ userId: req.params.userId })
      .populate({
        path: "questionId",
      })
      .sort({ createdAt: -1 });

    res.json(responses);
  } catch (error) {
    console.error("❌ Error fetching MCQ responses:", error);
    res.status(500).json({ error: "Failed to fetch MCQ responses" });
  }
});

// Get single response by ID
router.get("/:id", decodeValues, async (req, res) => {
  try {
    const response = await MCQResponse.findById(req.params.id)
      .populate({
        path: "questionId",
      })
      .lean();

    if (!response) return res.status(404).json({ error: "Response not found" });

    res.json(response);
  } catch (error) {
    console.error("❌ Error fetching response:", error);
    res.status(500).json({ error: "Failed to fetch MCQ response" });
  }
});

module.exports = router;
