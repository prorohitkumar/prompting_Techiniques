const express = require('express');
const router = express.Router();
const Folder = require('../models/Folder');
const Question = require('../models/SubjectiveQuestion');
const decodeValues = require('../middleware/decodeValues');

const resequenceQuestions = async (folderId) => {
  if (!folderId) return;
  const questions = await Question.find({ folder: folderId }).sort({ questionNum: 1, createdAt: 1 });
  for (let i = 0; i < questions.length; i++) {
    const targetNum = i + 1;
    if (questions[i].questionNum !== targetNum) {
      await Question.findByIdAndUpdate(questions[i]._id, { questionNum: targetNum });
    }
  }
};

// Get all subjective questions (with optional folder filter)
router.get("/", decodeValues, async (req, res) => {
  try {
    const { folder, active, companyId, departmentId } = req.query;

    // Step 1: Only active folders of area "subjectivequestion"
    const baseFilter = { active: true, area: "subjectivequestion" };
    if (folder) baseFilter._id = folder;

    // Step 2: Filter by company if provided
    if (companyId) {
      baseFilter["attachments.company_id"] = String(companyId);
    }

    // Step 3: Filter by department inside attachments
    if (companyId && departmentId) {
      baseFilter.attachments = {
        $elemMatch: {
          company_id: String(companyId),
          departments: { $elemMatch: { department_id: String(departmentId) } },
        },
      };
    } else if (!companyId && departmentId) {
      baseFilter.attachments = {
        $elemMatch: {
          departments: { $elemMatch: { department_id: String(departmentId) } },
        },
      };
    }

    // Step 4: Find eligible folders
    const eligibleFolders = await Folder.find(baseFilter)
      .select("_id name active area")
      .lean();

    if (!eligibleFolders.length) {
      return res.json([]);
    }

    const folderIds = eligibleFolders.map((f) => f._id);

    // Step 5: Fetch questions from these folders
    const qFilter = { folder: { $in: folderIds } };
    if (typeof active !== "undefined") {
      qFilter.active = active === "true";
    }

    const questions = await Question.find(qFilter)
      .populate("folder", "name active area")
      .sort({ createdAt: -1 })
      .lean();

    // Step 6: Apply folder.active override and flatten name
    const adjusted = questions.map((q) => {
      const f = q.folder;

      return {
        ...q,
        folderName: f?.name || "Uncategorized",
        folder: f?._id,
      };
    });

    res.json(adjusted);
  } catch (err) {
    console.error("Error fetching subjective questions:", err);
    res.status(500).json({ error: "Failed to fetch questions" });
  }
});

// Get single question
router.get('/:id', decodeValues, async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid question id' });
    }
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }
    res.json(question);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add new question
router.post('/add', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can add questions"
      });
    }

    const { questionNum, question, folder, active, expectedPoints } = req.body;
    if (!question || !folder || !expectedPoints) {
      return res.status(400).json({
        error: 'Missing required fields',
        details: 'Question, folder and expectedPoints are required'
      });
    }

    let finalQuestionNum = questionNum;
    if (!finalQuestionNum) {
      const lastQuestion = await Question.findOne({ folder }).sort({ questionNum: -1 }).lean();
      finalQuestionNum = (lastQuestion?.questionNum || 0) + 1;
    } else {
      const existing = await Question.findOne({ folder, questionNum: finalQuestionNum });
      if (existing) {
        await Question.updateMany(
          { folder, questionNum: { $gte: finalQuestionNum } },
          { $inc: { questionNum: 1 } }
        );
      }
    }

    const newId = 'q' + Date.now(); // Simplified ID generation

    const newQuestion = new Question({
      id: newId,
      questionNum: finalQuestionNum,
      question: question.trim(),
      folder,
      active: typeof active === 'undefined' ? true : !!active,
      expectedPoints: Array.isArray(expectedPoints) ? expectedPoints : null,
    });

    const savedQuestion = await newQuestion.save();
    res.status(201).json({
      success: true,
      message: 'Question added successfully',
      question: savedQuestion
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to add question',
      details: error.message
    });
  }
});

// Edit question
router.put('/:id', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can edit questions"
      });
    }

    const { questionNum, question, folder, active, expectedPoints } = req.body;

    // Validate ID
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid question id' });
    }

    // Prepare update data
    const updateData = {};

    if (typeof questionNum !== 'undefined') updateData.questionNum = questionNum;
    if (typeof question !== 'undefined') updateData.question = question.trim();
    if (typeof folder !== 'undefined') updateData.folder = folder;
    if (typeof active !== 'undefined') updateData.active = !!active;
    if (typeof expectedPoints !== 'undefined') {
      updateData.expectedPoints = Array.isArray(expectedPoints) ? expectedPoints : [];
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        error: 'No valid fields provided',
        details: 'You must provide at least one field to update',
      });
    }

    const oldDoc = await Question.findById(req.params.id).lean();
    if (!oldDoc) return res.status(404).json({ error: 'Question not found' });

    // Handle shift if questionNum is changing within the SAME folder
    if (updateData.questionNum && (!updateData.folder || updateData.folder.toString() === oldDoc.folder.toString())) {
      if (Number(updateData.questionNum) !== oldDoc.questionNum) {
        if (Number(updateData.questionNum) > oldDoc.questionNum) {
          await Question.updateMany(
            { folder: oldDoc.folder, questionNum: { $gt: oldDoc.questionNum, $lte: Number(updateData.questionNum) } },
            { $inc: { questionNum: -1 } }
          );
        } else {
          await Question.updateMany(
            { folder: oldDoc.folder, questionNum: { $gte: Number(updateData.questionNum), $lt: oldDoc.questionNum } },
            { $inc: { questionNum: 1 } }
          );
        }
      }
    }

    const updatedQuestion = await Question.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!updatedQuestion) {
      return res.status(404).json({ error: 'Question not found' });
    }

    // If folder changed, resequence both
    if (updateData.folder && updateData.folder.toString() !== oldDoc.folder.toString()) {
      await resequenceQuestions(oldDoc.folder);
      await resequenceQuestions(updateData.folder);
    }

    res.json({
      success: true,
      message: 'Question updated successfully',
      question: updatedQuestion,
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to update question',
      details: error.message,
    });
  }
});

// Delete question
router.delete('/:id', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can delete questions"
      });
    }

    const { id } = req.params;
    const item = await Question.findById(id).lean();
    if (!item) return res.status(404).json({ error: 'Question not found' });

    await Question.findByIdAndDelete(id);
    await resequenceQuestions(item.folder);
    res.json({
      success: true,
      message: 'Question deleted successfully and numbering updated'
    });
  } catch (error) {
    console.error('Error deleting question:', error);
    res.status(500).json({
      error: 'Failed to delete question',
      details: error.message
    });
  }
});

// Bulk attach a system prompt to multiple questions
router.post('/attach-system-prompt', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can attach system prompts to questions"
      });
    }

    const { systemPromptId, questionIds } = req.body;
    if (!Array.isArray(questionIds) || questionIds.length === 0) {
      return res.status(400).json({ error: 'questionIds[] is required' });
    }

    // Find all affected questions
    const questions = await Question.find({ _id: { $in: questionIds } });
    const overwritten = [];
    const attached = [];
    const detached = [];

    for (const q of questions) {
      if (systemPromptId && q.systemPrompt && String(q.systemPrompt) !== String(systemPromptId)) {
        overwritten.push(q._id);
      }
      if (systemPromptId && !q.systemPrompt) {
        attached.push(q._id);
      }
      if (!systemPromptId && q.systemPrompt) {
        detached.push(q._id);
      }
    }

    // Overwrite or detach systemPrompt for all
    const result = await Question.updateMany(
      { _id: { $in: questionIds } },
      { $set: { systemPrompt: systemPromptId || null } }
    );

    res.json({
      success: true,
      modifiedCount: result.modifiedCount,
      overwritten,
      attached,
      detached
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to bulk attach/detach system prompt', details: error.message });
  }
});

// Reorder Questions (Batch update for positions)
router.post("/reorder", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const { orders } = req.body;
    if (!Array.isArray(orders) || orders.length === 0) {
      return res.status(400).json({ error: "Invalid orders format" });
    }

    // Identify all folders involved
    const items = await Question.find({ _id: { $in: orders.map(o => o.id) } }).select('folder').lean();
    const folderIds = [...new Set(items.map(i => i.folder.toString()))];

    // 1. Move ALL questions in these folders to a very high range to clear the track
    await Question.updateMany(
      { folder: { $in: folderIds } },
      { $inc: { questionNum: 100000 } }
    );

    // 2. Apply requested orders
    const ops = orders.map(item => ({
      updateOne: {
        filter: { _id: item.id },
        update: { $set: { questionNum: item.questionNum } }
      }
    }));

    await Question.bulkWrite(ops);

    // 3. For any questions in these folders that WEREN'T in the orders array, 
    // resequence them to follow the ordered ones
    for (const fId of folderIds) {
      const remaining = await Question.find({
        folder: fId,
        questionNum: { $gt: 50000 } // Still in high range
      }).sort({ questionNum: 1 });

      if (remaining.length > 0) {
        const lastOrdered = await Question.findOne({ folder: fId, questionNum: { $lt: 50000 } })
          .sort({ questionNum: -1 })
          .lean();

        let nextPos = (lastOrdered?.questionNum || 0) + 1;
        for (const rem of remaining) {
          await Question.findByIdAndUpdate(rem._id, { questionNum: nextPos++ });
        }
      }
    }

    res.json({ success: true, message: "Order updated successfully" });
  } catch (error) {
    console.error("Error reordering questions:", error);
    res.status(500).json({ error: "Failed to reorder questions", details: error.message });
  }
});

module.exports = router;
