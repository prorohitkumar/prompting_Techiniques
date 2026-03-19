const express = require("express");
const router = express.Router();
const Folder = require('../models/Folder');
const MCQQuestion = require("../models/MCQQuestion");
const DiagnosticMetric = require("../models/DiagnosticMetric");
const decodeValues = require('../middleware/decodeValues');
const multer = require('multer');
const ExcelJS = require('exceljs');
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const resequenceQuestions = async (folderId) => {
  if (!folderId) return;
  const questions = await MCQQuestion.find({ folder: folderId }).sort({ questionNum: 1, createdAt: 1 });
  for (let i = 0; i < questions.length; i++) {
    const targetNum = i + 1;
    if (questions[i].questionNum !== targetNum) {
      await MCQQuestion.findByIdAndUpdate(questions[i]._id, { questionNum: targetNum });
    }
  }
};

// Get all MCQs (optionally filter by folder, company, or department)
router.get("/", decodeValues, async (req, res) => {
  try {
    const { folder, showAnswers, active, companyId, departmentId } = req.query;

    const wantActive =
      typeof active !== "undefined" ? active === "true" : undefined;
    const includeAnswers = showAnswers === "true";

    // STEP 1: Start with base filter
    const baseFilter = { area: "mcq" };
    if (folder) baseFilter._id = folder;

    if (typeof active !== "undefined" && active !== "all") {
      baseFilter.active = active === "true";
    }

    // STEP 2 & 3: Attachments filter
    if (companyId && departmentId) {
      baseFilter.attachments = {
        $elemMatch: {
          company_id: String(companyId),
          departments: { $elemMatch: { department_id: String(departmentId) } },
        },
      };
    } else if (companyId) {
      if (companyId === 'null') {
        baseFilter.attachments = { $size: 0 };
      } else {
        baseFilter.attachments = {
          $elemMatch: { company_id: String(companyId) },
        };
      }
    } else if (departmentId) {
      if (departmentId === 'null') {
        baseFilter.$or = [
          { attachments: { $size: 0 } },
          { "attachments.departments": { $size: 0 } }
        ];
      } else {
        baseFilter.attachments = {
          $elemMatch: {
            departments: { $elemMatch: { department_id: String(departmentId) } },
          },
        };
      }
    }

    // STEP 4: Get matching folders
    const eligibleFolders = await Folder.find(baseFilter)
      .select("_id name")
      .lean();

    if (!eligibleFolders.length) {
      return res.json([]);
    }

    const folderIds = eligibleFolders.map((f) => f._id);

    const mcqFilter = { folder: { $in: folderIds } };
    if (typeof active !== "undefined" && active !== "all") {
      mcqFilter.active = active === "true";
    }

    const projection = includeAnswers ? "" : "-correctAnswers";

    const mcqs = await MCQQuestion.find(mcqFilter)
      .select(projection)
      .populate("folder", "_id name isMaster")
      .sort({ questionNum: 1 })
      .lean();

    // STEP 6: Format
    const result = mcqs.map((m) => ({
      ...m,
      folder: m.folder?._id,
      folderName: m.folder?.name,
      isMasterFolder: m.folder?.isMaster || false
    }));
    res.json(result);
  } catch (err) {
    console.error("Error fetching MCQs:", err);
    res.status(500).json({ error: "Failed to fetch MCQs" });
  }
});

// Get single MCQ by ID
router.get("/:id", decodeValues, async (req, res) => {
  try {
    const { showAnswers } = req.query;
    const projection =
      showAnswers === "true" ? "" : "-correctAnswers";

    const mcq = await MCQQuestion.findById(req.params.id)
      .select(projection)

    if (!mcq) return res.status(404).json({ error: "MCQ not found" });
    res.json(mcq);
  } catch (error) {
    console.error("❌ Error fetching MCQ:", error);
    res.status(500).json({ error: "Failed to fetch MCQ" });
  }
});

// Create new MCQ
router.post("/add", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can create MCQs"
      });
    }

    const {
      questionNum,
      question,
      options,
      correctAnswers,
      folder,
      questionType,
      rationale,
      bloomsLevel,
      diagnosticMetric
    } = req.body;

    let finalQuestionNum = questionNum;
    if (!finalQuestionNum) {
      const lastQuestion = await MCQQuestion.findOne({ folder }).sort({ questionNum: -1 }).lean();
      finalQuestionNum = (lastQuestion?.questionNum || 0) + 1;
    } else {
      const existing = await MCQQuestion.findOne({ folder, questionNum: finalQuestionNum });
      if (existing) {
        // If questionNum is provided and exists, we could either error or bump others.
        // For simplicity and matching user's "smart" request, let's bump following questions.
        await MCQQuestion.updateMany(
          { folder, questionNum: { $gte: finalQuestionNum } },
          { $inc: { questionNum: 1 } }
        );
      }
    }

    const mcq = new MCQQuestion({
      questionNum: finalQuestionNum,
      question,
      options: options.map((o) => ({ text: o })),
      correctAnswers,
      rationale,
      folder,
      questionType: questionType || "single",
      bloomsLevel,
      diagnosticMetric,
      active: typeof req.body.active === 'undefined' ? true : !!req.body.active,
    });

    await mcq.save();
    res.status(201).json(mcq);
  } catch (error) {
    console.error("❌ Error creating MCQ:", error);
    res.status(500).json({ error: "Failed to create MCQ" });
  }
});

// Update MCQ
router.put("/:id", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can update MCQs"
      });
    }

    const { id } = req.params;
    const {
      questionNum,
      question,
      options,
      correctAnswers,
      folder,
      questionType,
      rationale,
      active,
      bloomsLevel,
      diagnosticMetric
    } = req.body;

    // Validate ID format
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: "Invalid question ID." });
    }

    // Build dynamic update object
    const updateData = {};

    if (typeof questionNum !== "undefined") updateData.questionNum = questionNum;
    if (typeof question !== "undefined") updateData.question = question;
    if (typeof options !== "undefined") {
      if (!Array.isArray(options) || options.length < 2) {
        return res
          .status(400)
          .json({ error: "At least two options are required." });
      }
      updateData.options = options.map((o) => ({ text: o }));
    }
    if (typeof correctAnswers !== "undefined") {
      if (!Array.isArray(correctAnswers) || correctAnswers.length === 0) {
        return res
          .status(400)
          .json({ error: "At least one correct answer must be provided." });
      }
      updateData.correctAnswers = correctAnswers;
    }
    if (typeof rationale !== "undefined") {
      if (!rationale.trim()) {
        return res
          .status(400)
          .json({ error: "Rationale (explanation) cannot be empty." });
      }
      updateData.rationale = rationale;
    }
    if (typeof folder !== "undefined") updateData.folder = folder;
    if (typeof questionType !== "undefined")
      updateData.questionType = questionType || "single";
    if (typeof active !== "undefined") updateData.active = !!active;
    if (typeof bloomsLevel !== "undefined") updateData.bloomsLevel = bloomsLevel;
    if (typeof diagnosticMetric !== "undefined") updateData.diagnosticMetric = diagnosticMetric;

    // Require at least one field to update
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        error: "No valid fields provided to update.",
      });
    }

    const oldDoc = await MCQQuestion.findById(id).lean();
    if (!oldDoc) return res.status(404).json({ error: "MCQ not found." });

    // Handle shift if questionNum is changing within the SAME folder
    if (updateData.questionNum && (!updateData.folder || updateData.folder.toString() === oldDoc.folder.toString())) {
      if (Number(updateData.questionNum) !== oldDoc.questionNum) {
        // Simple shift logic: move others out of the way
        if (Number(updateData.questionNum) > oldDoc.questionNum) {
          await MCQQuestion.updateMany(
            { folder: oldDoc.folder, questionNum: { $gt: oldDoc.questionNum, $lte: Number(updateData.questionNum) } },
            { $inc: { questionNum: -1 } }
          );
        } else {
          await MCQQuestion.updateMany(
            { folder: oldDoc.folder, questionNum: { $gte: Number(updateData.questionNum), $lt: oldDoc.questionNum } },
            { $inc: { questionNum: 1 } }
          );
        }
      }
    }

    const updated = await MCQQuestion.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updated) return res.status(404).json({ error: "MCQ not found." });

    // If folder changed, resequence both old and new folders
    if (updateData.folder && updateData.folder.toString() !== oldDoc.folder.toString()) {
      await resequenceQuestions(oldDoc.folder);
      await resequenceQuestions(updateData.folder);
    }

    res.json({
      success: true,
      message: "MCQ updated successfully",
      mcq: updated,
    });
  } catch (error) {
    console.error("❌ Error updating MCQ:", error);
    res.status(500).json({ error: "Failed to update MCQ", details: error.message });
  }
});

// Delete MCQ
router.delete("/:id", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can delete MCQs"
      });
    }

    const { id } = req.params;
    const item = await MCQQuestion.findById(id).lean();
    if (!item) return res.status(404).json({ error: "MCQ not found." });

    await MCQQuestion.findByIdAndDelete(id);
    await resequenceQuestions(item.folder);
    res.json({ message: "MCQ deleted successfully and numbering updated." });
  } catch (error) {
    console.error("❌ Error deleting MCQ:", error);
    res.status(500).json({ error: "Failed to delete MCQ" });
  }
});

// Bulk upload MCQs from Excel
router.post("/bulk-upload", decodeValues, upload.single('file'), async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can upload MCQs"
      });
    }

    const { folderId } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded." });
    }

    if (!folderId) {
      return res.status(400).json({ error: "Folder ID is required." });
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const worksheet = workbook.getWorksheet(1);

    if (!worksheet) {
      return res.status(400).json({ error: "Invalid Excel: No worksheet found." });
    }

    const allDiagnosticMetrics = await DiagnosticMetric.find({});
    const metricMap = new Map(allDiagnosticMetrics.map(m => [m.name.toLowerCase().trim(), m._id]));
    const validBlooms = ["remember", "understand", "apply", "analyze", "evaluate", "create"];

    const questions = [];
    const errors = [];

    // Get current max question number in folder to automatically assign sequential numbers
    const existingQuestions = await MCQQuestion.find({ folder: folderId }).select('questionNum').lean();
    let nextNum = existingQuestions.length > 0 ? Math.max(...existingQuestions.map(q => q.questionNum)) + 1 : 1;

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // Skip header

      const rowErr = [];
      const questionText = row.getCell(2).value;
      const option1 = row.getCell(3).value;
      const option2 = row.getCell(4).value;
      const option3 = row.getCell(5).value;
      const option4 = row.getCell(6).value;
      const correctIndicesStr = row.getCell(7).value;
      const qType = String(row.getCell(8).value || "single").toLowerCase().trim();
      const rationale = row.getCell(9).value;
      const bloomsLevel = String(row.getCell(10).value || "").toLowerCase().trim();
      const dimName = String(row.getCell(11).value || "").toLowerCase().trim();
      const subDimName = String(row.getCell(12).value || "").toLowerCase().trim();

      // Mandatory check
      if (!questionText) rowErr.push("Question text is missing");
      if (!option1 || !option2) rowErr.push("At least two options (Option 1 & 2) are required");
      if (!correctIndicesStr) rowErr.push("Correct indices are missing");
      if (!rationale) rowErr.push("Rationale is missing");
      if (!dimName) rowErr.push("Dimension is missing");
      if (!subDimName) rowErr.push("Sub-dimension is missing");

      // Metric & Dimension check
      const metric = allDiagnosticMetrics.find(m => m.name.toLowerCase().trim() === subDimName);
      if (!metric) {
        rowErr.push(`Invalid Sub-dimension: "${subDimName}"`);
      } else {
        if (metric.dimensions.toLowerCase().trim() !== dimName) {
          rowErr.push(`Dimension mismatch: "${dimName}" does not match Sub-dimension "${subDimName}" (Expected: "${metric.dimensions}")`);
        }
      }

      // Blooms check
      if (bloomsLevel && !validBlooms.includes(bloomsLevel)) {
        rowErr.push(`Invalid Blooms Level: "${bloomsLevel}". Must be one of: ${validBlooms.join(", ")}`);
      }

      // QType check
      if (qType && qType !== "single" && qType !== "multiple") {
        rowErr.push(`Invalid Question Type: "${qType}". Must be "single" or "multiple"`);
      }

      if (rowErr.length > 0) {
        errors.push({ row: rowNumber, errors: rowErr });
        return;
      }

      const optionsArr = [option1, option2];
      if (option3) optionsArr.push(option3);
      if (option4) optionsArr.push(option4);

      // Parse correct indices
      let correctAnswers = String(correctIndicesStr)
        .split(',')
        .map(i => parseInt(i.trim()) - 1)
        .filter(i => !isNaN(i) && i >= 0 && i < optionsArr.length);

      if (correctAnswers.length === 0) {
        errors.push({ row: rowNumber, errors: ["No valid correct indices found matching the options provided"] });
        return;
      }

      questions.push({
        questionNum: nextNum++,
        question: String(questionText),
        options: optionsArr.map(o => ({ text: String(o) })),
        correctAnswers,
        rationale: String(rationale),
        questionType: qType || "single",
        bloomsLevel: bloomsLevel || "remember",
        diagnosticMetric: metric?._id,
        folder: folderId,
        active: true
      });
    });

    if (errors.length > 0) {
      return res.status(400).json({
        error: "Validation failed for some rows",
        message: "Please fix the following errors in your Excel file and try again.",
        details: errors
      });
    }

    if (questions.length === 0) {
      return res.status(400).json({ error: "No valid questions found in Excel." });
    }

    // Bulk insert
    try {
      await MCQQuestion.insertMany(questions);
      res.status(201).json({
        success: true,
        message: `Successfully uploaded ${questions.length} questions.`
      });
    } catch (insertError) {
      console.error("Insert error:", insertError);
      res.status(500).json({
        error: "Failed to save questions to database",
        details: insertError.message
      });
    }

  } catch (error) {
    console.error("❌ Error uploading MCQs:", error);
    res.status(500).json({ error: "Failed to process upload", details: error.message });
  }
});

// Reorder MCQs (Batch update for positions)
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
    const items = await MCQQuestion.find({ _id: { $in: orders.map(o => o.id) } }).select('folder').lean();
    const folderIds = [...new Set(items.map(i => i.folder.toString()))];

    // 1. Move ALL questions in these folders to a very high range to clear the track
    await MCQQuestion.updateMany(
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

    await MCQQuestion.bulkWrite(ops);

    // 3. For any questions in these folders that WEREN'T in the orders array, 
    // resequence them to follow the ordered ones
    for (const fId of folderIds) {
      const remaining = await MCQQuestion.find({
        folder: fId,
        questionNum: { $gt: 50000 } // Still in high range
      }).sort({ questionNum: 1 });

      if (remaining.length > 0) {
        const lastOrdered = await MCQQuestion.findOne({ folder: fId, questionNum: { $lt: 50000 } })
          .sort({ questionNum: -1 })
          .lean();

        let nextPos = (lastOrdered?.questionNum || 0) + 1;
        for (const rem of remaining) {
          await MCQQuestion.findByIdAndUpdate(rem._id, { questionNum: nextPos++ });
        }
      }
    }

    res.json({ success: true, message: "Order updated successfully" });
  } catch (error) {
    console.error("Error reordering MCQs:", error);
    res.status(500).json({ error: "Failed to reorder questions", details: error.message });
  }
});


// Download Excel Template for MCQ Upload
router.get("/template/download", decodeValues, async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();

    // Worksheet 1: Template
    const worksheet = workbook.addWorksheet('MCQ Template');
    worksheet.columns = [
      { header: 'Question Num', key: 'qNum', width: 15 },
      { header: 'Question Text', key: 'qText', width: 40 },
      { header: 'Option 1', key: 'opt1', width: 25 },
      { header: 'Option 2', key: 'opt2', width: 25 },
      { header: 'Option 3', key: 'opt3', width: 25 },
      { header: 'Option 4', key: 'opt4', width: 25 },
      { header: 'Correct Indices (1,2..)', key: 'correct', width: 25 },
      { header: 'Question Type (single/multiple)', key: 'type', width: 30 },
      { header: 'Rationale', key: 'rationale', width: 40 },
      { header: 'Blooms Level', key: 'blooms', width: 20 },
      { header: 'Dimension (Must Match)', key: 'dimension', width: 25 },
      { header: 'Sub-dimension (Must Match)', key: 'subDimension', width: 30 },
    ];

    // Style the header
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Add sample data
    const allMetrics = await DiagnosticMetric.find({}).lean();
    const sampleMetric = allMetrics.length > 0 ? allMetrics[0] : null;

    worksheet.addRow([
      1,
      'What is the capital of France?',
      'Paris', 'London', 'Berlin', 'Madrid',
      '1',
      'single',
      'Paris is the capital of France.',
      'remember',
      sampleMetric ? sampleMetric.dimensions : 'Example Dimension',
      sampleMetric ? sampleMetric.name : 'Example Sub-dimension'
    ]);

    // Worksheet 2: Instructions & Valid Values
    const instrSheet = workbook.addWorksheet('Instructions & Valid Values');
    instrSheet.columns = [
      { header: 'Field', width: 20 },
      { header: 'Description / Valid Values', width: 80 }
    ];
    instrSheet.getRow(1).font = { bold: true };

    instrSheet.addRow(['Question Num', 'This field is ignored. Questions are automatically auto-numbered sequentially starting from the latest count in the category.']);
    instrSheet.addRow(['Question Text', 'Mandatory. The main question text.']);
    instrSheet.addRow(['Options (1-4)', 'At least Option 1 and Option 2 are mandatory.']);
    instrSheet.addRow(['Correct Indices', 'Mandatory. 1-based indices of correct options. For single choice, use "1". For multiple, use "1,2,3".']);
    instrSheet.addRow(['Question Type', 'Value MUST be "single" or "multiple" (lowercase).']);
    instrSheet.addRow(['Rationale', 'Mandatory. Explanation for the correct answer.']);
    instrSheet.addRow(['Blooms Level', 'One of: remember, understand, apply, analyze, evaluate, create (case-insensitive).']);
    instrSheet.addRow(['Dimension', 'MUST EXACTLY MATCH the dimension associated with the Sub-dimension (see list below).']);
    instrSheet.addRow(['Sub-dimension', 'MUST EXACTLY MATCH one of the names listed below.']);

    instrSheet.addRow([]); // Spacer
    const headerRow = instrSheet.addRow(['VALID SUB-DIMENSIONS', '(Dimension)']);
    headerRow.font = { bold: true, color: { argb: 'FF0000FF' } };

    allMetrics.forEach(m => {
      instrSheet.addRow([m.name, `(${m.dimensions})`]);
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=' + 'MCQ_Bulk_Upload_Template.xlsx'
    );

    await workbook.xlsx.write(res);
    res.status(200).end();
  } catch (err) {
    console.error("Template error:", err);
    res.status(500).json({ error: "Failed to generate template" });
  }
});

module.exports = router;
