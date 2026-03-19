const express = require('express');
const router = express.Router();
const Company = require('../models/Company');
const Department = require('../models/Department');
const decodeValues = require('../middleware/decodeValues');
const User = require('../models/User');
const MCQResponse = require('../models/MCQResponse');
const SubjectiveResponse = require('../models/SubjectiveResponse');
const LevelResponse = require('../models/LevelResponse');
const ExcelJS = require('exceljs');
const Folder = require('../models/Folder');
const MCQQuestion = require('../models/MCQQuestion');
const SubjectiveQuestion = require('../models/SubjectiveQuestion');
const Level = require('../models/Level');
const EvaluationMetric = require('../models/EvaluationMetric');
const DiagnosticMetric = require('../models/DiagnosticMetric');

router.get('/', decodeValues, async (req, res) => {
  const { id } = req.query;

  try {
    // If id is provided → return only one
    if (id) {
      const company = await Company.findOne({ company_id: id });
      if (!company)
        return res.status(404).json({
          success: false,
          message: "Company not found",
          companyId: id
        });

      // Fetch department details
      const departmentsData = await Department.find({ department_id: { $in: company.departments } });

      // Create compact map: { id: name }
      const departmentMap = {};
      departmentsData.forEach(department => departmentMap[department.department_id] = department.department_name || null);

      return res.json({
        success: true,
        company: {
          company_id: company.company_id,
          company_name: company.company_name,
          departments: departmentMap,
          createdAt: company.createdAt
        }
      });
    }

    // Otherwise return all companies
    const companies = await Company.find();

    const allDepartmentIds = [...new Set(companies.flatMap(c => c.departments))];
    const departmentsData = await Department.find({ department_id: { $in: allDepartmentIds } });

    const departmentLookup = {};
    departmentsData.forEach(department => { departmentLookup[department.department_id] = department.department_name });

    // Format each company
    const output = companies.map(c => ({
      company_id: c.company_id,
      company_name: c.company_name,
      departments: c.departments.reduce((acc, id) => {
        acc[id] = departmentLookup[id] || null;
        return acc;
      }, {}),
      createdAt: c.createdAt,
    }));

    res.json(output);

  } catch (error) {
    console.error("Error fetching company(s):", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch company(s)",
      error: error.message,
      stack: error.stack
    });
  }
});

// Create one or many companies
router.post('/', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can create companies"
      });
    }

    const payload = Array.isArray(req.body) ? req.body : [req.body];

    const companies = await Company.insertMany(payload, { ordered: false });

    res.status(201).json({ success: true, companies });

  } catch (error) {
    console.error("Error creating company(s):", error);
    res.status(500).json({
      success: false,
      message: "Failed to create company(s)",
      error: error.message,
      stack: error.stack
    });
  }
});

// Update one or many companies
router.put('/', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can update companies"
      });
    }

    const updates = Array.isArray(req.body) ? req.body : [req.body];
    const companyIds = updates.map(u => u.company_id);
    const existingCompanies = await Company.find({ company_id: { $in: companyIds } });
    const existingCompanyIds = new Set(existingCompanies.map(c => c.company_id));
    const missingCompanies = companyIds.filter(id => !existingCompanyIds.has(id));

    if (missingCompanies.length > 0) {
      return res.status(404).json({
        success: false,
        message: `Update failed. The following company ID(s) do not exist: ${missingCompanies.join(', ')}`,
        missingCompanies
      });
    }

    // Validate departments exist if provided
    for (const item of updates) {
      if (item.departments && Array.isArray(item.departments) && item.departments.length > 0) {
        const departmentsData = await Department.find({ department_id: { $in: item.departments } });
        const foundDepartmentIds = new Set(departmentsData.map(d => d.department_id));

        const invalidDepts = item.departments.filter(deptId => !foundDepartmentIds.has(deptId));

        if (invalidDepts.length > 0) {
          return res.status(400).json({
            success: false,
            message: `Invalid department(s) provided for company '${item.company_id}'. These departments do not exist: ${invalidDepts.join(', ')}`,
            invalidDepartments: invalidDepts
          });
        }
      }
    }

    const bulkOps = updates.map(item => ({
      updateOne: {
        filter: { company_id: item.company_id },
        update: { $set: item },
        upsert: false
      }
    }));

    const result = await Company.bulkWrite(bulkOps, { ordered: false });

    // Optionally return refreshed data with department names
    const companies = await Company.find({ company_id: { $in: companyIds } });

    const allDepartmentIds = [...new Set(companies.flatMap(c => c.departments || []))];
    const departmentsData = await Department.find({ department_id: { $in: allDepartmentIds } });

    const departmentMap = {};
    departmentsData.forEach(o => departmentMap[o.department_id] = o.department_name || null);

    const response = companies.map(c => ({
      company_id: c.company_id,
      company_name: c.company_name,
      departments: (c.departments || []).reduce((acc, id) => {
        acc[id] = departmentMap[id] || null;
        return acc;
      }, {})
    }));

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "No companies were updated as the provided IDs did not match any records.",
        result
      });
    }

    res.json({
      success: true,
      message: `Successfully updated ${result.modifiedCount} company(s).`,
      result,
      companies: response
    });

  } catch (error) {
    console.error("Error updating company(s):", error);
    res.status(500).json({
      success: false,
      message: "Failed to update company(s)",
      error: error.message,
      stack: error.stack
    });
  }
});

// Delete one or many companies
router.delete('/', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can delete companies"
      });
    }

    const ids = Array.isArray(req.body.ids) ? req.body.ids : [req.body.ids];

    if (!ids || !ids.length)
      return res.status(400).json({
        success: false,
        message: "ids array is required in body"
      });

    const result = await Company.deleteMany({ company_id: { $in: ids } });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Deletion failed. No companies found with the provided IDs.",
        companyIds: ids
      });
    }

    res.json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} company(s).`,
      deletedCount: result.deletedCount,
      companyIds: ids
    });

  } catch (error) {
    console.error("Error deleting company(s):", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete company(s)",
      error: error.message,
      stack: error.stack
    });
  }
});

// Export Company Assessment Report to Excel
router.get('/:company_id/export-report', decodeValues, async (req, res) => {
  const { company_id } = req.params;

  try {
    // 1. Fetch Users belonging to the company
    const users = await User.find({ company_id }).lean();
    if (!users.length) {
      return res.status(404).json({ success: false, message: "No users found for this company" });
    }

    const userIds = users.map(u => u._id);
    const userMap = users.reduce((acc, u) => {
      acc[u._id.toString()] = u;
      return acc;
    }, {});

    // 2. Fetch all responses for these users
    const [mcqRaw, subjRaw, lvlRaw, rawEvalMetrics, allDiagMetrics] = await Promise.all([
      MCQResponse.find({ userId: { $in: userIds } }).sort({ createdAt: 1 }).lean(),
      SubjectiveResponse.find({ userId: { $in: userIds } }).sort({ createdAt: 1 }).lean(),
      LevelResponse.find({ userId: { $in: userIds } }).sort({ createdAt: 1 }).lean(),
      EvaluationMetric.find().lean(),
      DiagnosticMetric.find().lean()
    ]);

    const mcqResponses = mcqRaw.filter(r => r.questionSnapshot?.folder?.isMaster !== true);
    const subjectiveResponses = subjRaw.filter(r => r.questionSnapshot?.folder?.isMaster !== true);
    const levelResponses = lvlRaw;

    const allEvalMetrics = rawEvalMetrics.filter(m => !m.name.includes("Tip:"));

    // --- Prepare Summary Data ---
    // Fetch all active folders and questions attached to this company
    const activeFolders = await Folder.find({ "attachments.company_id": company_id, active: true }).lean();
    const folderIds = activeFolders.map(f => f._id);

    const [allMCQsInCompany, allSubjsInCompany, allLvlsInCompany] = await Promise.all([
      MCQQuestion.find({ folder: { $in: folderIds }, active: true }).lean(),
      SubjectiveQuestion.find({ folder: { $in: folderIds }, active: true }).lean(),
      Level.find({ folder: { $in: folderIds }, active: true }).lean()
    ]);

    // Group items by folder for quick access
    const itemsByFolder = activeFolders.reduce((acc, f) => {
      const fid = f._id.toString();
      acc[fid] = {
        mcqs: allMCQsInCompany.filter(q => q.folder?.toString() === fid),
        subjs: allSubjsInCompany.filter(q => q.folder?.toString() === fid),
        lvls: allLvlsInCompany.filter(l => l.folder?.toString() === fid)
      };
      return acc;
    }, {});

    const liveQMap = {};
    if (mcqResponses.length > 0) {
      const liveQuestions = await MCQQuestion.find(
        { _id: { $in: mcqResponses.map(r => r.questionId).filter(Boolean) } }
      ).populate('diagnosticMetric').lean();
      liveQuestions.forEach(q => { liveQMap[q._id.toString()] = q; });
    }

    // Track attempt count per user+question (rows sorted by createdAt asc)
    const attemptTracker = {};

    // 3. Create Excel Workbook
    const workbook = new ExcelJS.Workbook();

    // Fetch target company name to ensure strict labeling
    const targetComp = await Company.findOne({ company_id }).lean();
    const companyDisplayName = targetComp?.company_name || company_id;

    const safe = (v) => (v === undefined || v === null || v === '' ? '–' : v);

    const getMetricScore = (scores, name) => {
      if (!scores) return '–';
      const target = name.toLowerCase().trim();
      for (const key in scores) {
        if (key.toLowerCase().trim() === target) {
          const val = scores[key];
          if (val === 1 || val === '1') return '✔';
          if (val === 0 || val === '0') return '✖';
          return val;
        }
      }
      return '–';
    };

    const applyStandardHeaderStyle = (sheet) => {
      sheet.getRow(1).height = 35;
      sheet.getRow(1).eachCell((cell) => {
        const header = cell.value?.toString() || '';
        let bgColor = 'FF1E3A8A'; // Dark Blue

        if (header.includes('[MCQ]')) bgColor = 'FF0E7490'; // Distinct Cyan/Teal
        else if (header.includes('[SUB]')) bgColor = 'FF7C2D12'; // Rust
        else if (header.includes('[Game]')) bgColor = 'FF065F46'; // Forest Green
        else if (header === 'Total Progress') bgColor = 'FF22C55E'; // Vivid Green
        else if (header.includes('[Overall]')) bgColor = 'FF4B5563'; // Gray

        cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFFFFFFF' } },
          left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
          bottom: { style: 'thin', color: { argb: 'FFFFFFFF' } },
          right: { style: 'thin', color: { argb: 'FFFFFFFF' } }
        };
      });
    };

    const applyTableFormatting = (sheet) => {
      sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;

        if (rowNumber % 2 === 0) {
          row.eachCell((cell) => {
            if (!cell.fill || cell.fill.pattern === 'none') {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
            }
          });
        }

        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
          };
          if (!cell.alignment) cell.alignment = { vertical: 'middle', horizontal: 'center' };

          const val = cell.value?.toString();
          if (val === '✔') {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF22C55E' } }; // Vivid Green BG
            cell.font = { bold: true, color: { argb: 'FF000000' } }; // Black Tick
          } else if (val === '✖') {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEF4444' } }; // Vivid Red BG
            cell.font = { bold: true, color: { argb: 'FF000000' } }; // Black Cross
          }
        });
      });
    };

    const applyProficiencyStyle = (cell, level) => {
      if (!level || level === '–') return;

      const colors = {
        'Maturity': 'FF10B981',
        'Proficiency': 'FF3B82F6',
        'Fluency': 'FFF59E0B',
        'Literacy': 'FFEF4444'
      };

      const bgColor = colors[level];
      if (bgColor) {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
      } else {
        cell.font = { bold: true, color: { argb: 'FF000000' } };
      }
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    };

    // --- Sheet 0: Overall_User_Summary ---
    const summarySheet = workbook.addWorksheet('Overall_User_Summary');

    const getProficiencyLabel = (score) => {
      if (score >= 80) return "Maturity";
      if (score >= 57) return "Proficiency";
      if (score >= 30) return "Fluency";
      return "Literacy";
    };

    const foldersByArea = {
      mcq: activeFolders.filter(f => f.area === 'mcq'),
      subjective: activeFolders.filter(f => f.area === 'subjectivequestion'),
      level: activeFolders.filter(f => f.area === 'level')
    };

    const summaryColumns = [
      { header: 'Company', key: 'companyName', width: 22 },
      { header: 'Department', key: 'deptName', width: 22 },
      { header: 'Full Name', key: 'userName', width: 22 },
      { header: 'User Email', key: 'userEmail', width: 28 }
    ];

    // MCQ Area (Categories first then overall)
    foldersByArea.mcq.forEach(f => {
      summaryColumns.push({ header: `[MCQ] ${f.name} (%)`, key: `fProg_${f._id}`, width: 25 });
      summaryColumns.push({ header: `[MCQ] ${f.name} Accuracy`, key: `fAcc_${f._id}`, width: 25 });
      summaryColumns.push({ header: `[MCQ] ${f.name} Proficiency`, key: `fProf_${f._id}`, width: 25 });
    });
    summaryColumns.push(
      { header: '[Overall] MCQ Completion', key: 'mcqProg', width: 22 },
      { header: '[Overall] MCQ Accuracy', key: 'mcqScore', width: 22 },
      { header: '[Overall] MCQ Proficiency', key: 'mcqProf', width: 22 }
    );

    // Subjective Area
    foldersByArea.subjective.forEach(f => {
      summaryColumns.push({ header: `[SUB] ${f.name} (%)`, key: `fProg_${f._id}`, width: 25 });
      summaryColumns.push({ header: `[SUB] ${f.name} Score`, key: `fScore_${f._id}`, width: 25 });
    });
    summaryColumns.push(
      { header: '[Overall] Subj. Completion', key: 'subjProg', width: 22 },
      { header: '[Overall] Subj. Avg Score', key: 'subjScore', width: 22 }
    );

    // Game Area
    foldersByArea.level.forEach(f => {
      summaryColumns.push({ header: `[Game] ${f.name} (%)`, key: `fProg_${f._id}`, width: 25 });
      summaryColumns.push({ header: `[Game] ${f.name} Score`, key: `fScore_${f._id}`, width: 25 });
    });
    summaryColumns.push(
      { header: '[Overall] Game Completion', key: 'levelProg', width: 22 },
      { header: '[Overall] Game Avg Score', key: 'levelScore', width: 22 }
    );

    summaryColumns.push({ header: 'Total Progress', key: 'overallProg', width: 20 });

    summarySheet.columns = summaryColumns;
    applyStandardHeaderStyle(summarySheet);

    users.forEach(user => {
      const userIdStr = user._id.toString();
      const uDept = user.department_id;

      const assignedFolders = activeFolders.filter(f => {
        const att = f.attachments.find(a => a.company_id === company_id);
        return att && att.departments.some(d => d.department_id === uDept);
      });

      const assignedMCQ = allMCQsInCompany.filter(q => assignedFolders.some(f => f._id.equals(q.folder)));
      const assignedSubj = allSubjsInCompany.filter(q => assignedFolders.some(f => f._id.equals(q.folder)));
      const assignedLvl = allLvlsInCompany.filter(l => assignedFolders.some(f => f._id.equals(l.folder)));

      const completedMCQIds = new Set((user.progress?.completedMCQs || []).map(id => id.toString()));
      const completedSubjIds = new Set((user.progress?.completedQuestions || []).map(id => id.toString()));
      const completedLvlIds = new Set((user.progress?.completedLevels || []).map(id => id.toString()));

      const compMCQCount = assignedMCQ.filter(q => completedMCQIds.has(q._id.toString())).length;
      const compSubjCount = assignedSubj.filter(q => completedSubjIds.has(q._id.toString())).length;
      const compLvlCount = assignedLvl.filter(l => completedLvlIds.has(l._id.toString())).length;

      const mcqProg = assignedMCQ.length > 0 ? (compMCQCount / assignedMCQ.length) * 100 : 0;
      const subjProg = assignedSubj.length > 0 ? (compSubjCount / assignedSubj.length) * 100 : 0;
      const levelProg = assignedLvl.length > 0 ? (compLvlCount / assignedLvl.length) * 100 : 0;

      const totalItems = assignedMCQ.length + assignedSubj.length + assignedLvl.length;
      const totalComp = compMCQCount + compSubjCount + compLvlCount;
      const overallProg = totalItems > 0 ? (totalComp / totalItems) * 100 : 0;

      const uMCQResp = mcqResponses.filter(r => r.userId.toString() === userIdStr);
      const uSubjResp = subjectiveResponses.filter(r => r.userId.toString() === userIdStr);
      const uLvlResp = levelResponses.filter(r => r.userId.toString() === userIdStr);

      const mcqScoreVal = uMCQResp.length > 0 ? (uMCQResp.filter(r => r.isCorrect).length / uMCQResp.length) * 100 : 0;
      const subjScoreVal = uSubjResp.length > 0 ? uSubjResp.reduce((s, r) => s + (r.assessment?.totalScore || 0), 0) / uSubjResp.length : 0;
      const levelScoreVal = uLvlResp.length > 0 ? uLvlResp.reduce((s, r) => s + (r.assessment?.totalScore || 0), 0) / uLvlResp.length : 0;

      const rowData = {
        companyName: companyDisplayName,
        deptName: safe(user.department_name),
        userName: safe(user.name || user.username),
        userEmail: safe(user.email),
        mcqProg: mcqProg.toFixed(1) + '%',
        mcqScore: mcqScoreVal.toFixed(1) + '%',
        subjProg: subjProg.toFixed(1) + '%',
        subjScore: subjScoreVal.toFixed(1),
        levelProg: levelProg.toFixed(1) + '%',
        levelScore: levelScoreVal.toFixed(1),
        overallProg: overallProg.toFixed(1) + '%',
        mcqProf: getProficiencyLabel(mcqScoreVal)
      };

      activeFolders.forEach(f => {
        const fid = f._id.toString();
        const isAssigned = assignedFolders.some(af => af._id.toString() === fid);
        if (!isAssigned) {
          rowData[`fProg_${fid}`] = '–';
          if (f.area === 'mcq') { rowData[`fAcc_${fid}`] = '–'; rowData[`fProf_${fid}`] = '–'; }
          else { rowData[`fScore_${fid}`] = '–'; }
        } else {
          const items = itemsByFolder[fid];
          const fTotal = (items.mcqs?.length || 0) + (items.subjs?.length || 0) + (items.lvls?.length || 0);
          const fComp = (items.mcqs || []).filter(q => completedMCQIds.has(q._id.toString())).length +
            (items.subjs || []).filter(q => completedSubjIds.has(q._id.toString())).length +
            (items.lvls || []).filter(l => completedLvlIds.has(l._id.toString())).length;

          rowData[`fProg_${fid}`] = fTotal > 0 ? ((fComp / fTotal) * 100).toFixed(1) + '%' : '0.0%';
          if (f.area === 'mcq') {
            const fRes = uMCQResp.filter(r => items.mcqs.some(q => q._id.equals(r.questionId)));
            const fAcc = fRes.length > 0 ? (fRes.filter(r => r.isCorrect).length / fRes.length) * 100 : 0;
            rowData[`fAcc_${fid}`] = fAcc.toFixed(1) + '%';
            rowData[`fProf_${fid}`] = getProficiencyLabel(fAcc);
          } else {
            const sRes = uSubjResp.filter(r => items.subjs.some(q => q._id.equals(r.questionId)));
            const lRes = uLvlResp.filter(r => items.lvls.some(l => l._id.equals(r.levelId)));
            const sum = sRes.reduce((s, r) => s + (r.assessment?.totalScore || 0), 0) + lRes.reduce((s, r) => s + (r.assessment?.totalScore || 0), 0);
            const count = sRes.length + lRes.length;
            rowData[`fScore_${fid}`] = count > 0 ? (sum / count).toFixed(1) : '–';
          }
        }
      });

      const row = summarySheet.addRow(rowData);
      summaryColumns.forEach((col, idx) => {
        const cell = row.getCell(idx + 1);
        const val = cell.value?.toString();

        // 1. Apply Block shading
        const h = col.header?.toString() || '';
        if (h.includes('[MCQ]')) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F7FF' } };
        else if (h.includes('[SUB]')) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFAF0' } };
        else if (h.includes('[Game]')) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } };

        // 2. Apply Proficiency styling (overrides shading if match)
        if (['Maturity', 'Proficiency', 'Fluency', 'Literacy'].includes(val)) {
          applyProficiencyStyle(cell, val);
        }
      });
    });

    applyTableFormatting(summarySheet);

    // --- Sheet 1: MCQ_Responses ---
    const mcqSheet = workbook.addWorksheet('MCQ_Responses');
    mcqSheet.columns = [
      { header: 'Department', key: 'deptName', width: 22 },
      { header: 'Full Name', key: 'userName', width: 20 },
      { header: 'User Email', key: 'userEmail', width: 25 },
      { header: 'Attempt', key: 'attemptNo', width: 10 },
      { header: 'Q No', key: 'qNo', width: 10 },
      { header: 'Question', key: 'qText', width: 50 },
      { header: 'User Answer', key: 'userAnswer', width: 35 },
      { header: 'Correct Answer', key: 'correctAnswer', width: 35 },
      { header: 'Is Correct', key: 'isCorrect', width: 12 },
      { header: 'Dimension', key: 'dim', width: 20 },
      { header: 'Sub-dimension', key: 'subDim', width: 25 },
      { header: "Bloom's Level", key: 'bloom', width: 15 },
      { header: 'Proficiency', key: 'dimProf', width: 20 },
      { header: 'Submitted At', key: 'submittedAt', width: 20 }
    ];

    applyStandardHeaderStyle(mcqSheet);
    mcqResponses.forEach(r => {
      const u = userMap[r.userId.toString()] || {};
      const q = r.questionSnapshot || {};
      const liveQ = liveQMap[r.questionId?.toString()] || {};
      const dim = safe(liveQ.diagnosticMetric?.dimensions || q.diagnosticMetric?.dimensions);
      const uResps = mcqResponses.filter(mr => mr.userId.toString() === r.userId.toString() && (mr.questionSnapshot?.diagnosticMetric?.dimensions === dim || liveQMap[mr.questionId?.toString()]?.diagnosticMetric?.dimensions === dim));
      const prof = getProficiencyLabel(uResps.length > 0 ? (uResps.filter(mr => mr.isCorrect).length / uResps.length) * 100 : 0);

      const row = mcqSheet.addRow({
        deptName: safe(u.department_name),
        userName: safe(u.name || u.username),
        userEmail: safe(u.email),
        attemptNo: r.attemptNo || '1',
        qNo: safe(q.questionNum || liveQ.questionNum),
        qText: safe(q.questionText),
        userAnswer: (r.selectedOptions || []).map(i => q.options?.[i]?.text || `Opt ${i + 1}`).join(', ') || '–',
        correctAnswer: (q.correctAnswers || []).map(i => q.options?.[i]?.text || `Opt ${i + 1}`).join(', ') || '–',
        isCorrect: r.isCorrect ? 'Yes' : 'No',
        dim: dim,
        subDim: safe(liveQ.diagnosticMetric?.name || q.diagnosticMetric?.name),
        bloom: safe(liveQ.bloomsLevel),
        dimProf: prof,
        submittedAt: r.createdAt ? new Date(r.createdAt).toLocaleString() : '–'
      });
      const c = row.getCell(9);
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: r.isCorrect ? 'FF10B981' : 'FFEF4444' } };
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      applyProficiencyStyle(row.getCell(13), prof);
    });
    applyTableFormatting(mcqSheet);

    // --- Sheet 2: Subjective_Responses ---
    const subjSheet = workbook.addWorksheet('Subjective_Responses');
    const subjCols = [
      { header: 'Department', key: 'deptName', width: 22 },
      { header: 'Full Name', key: 'userName', width: 20 },
      { header: 'User Email', key: 'userEmail', width: 25 },
      { header: 'Q No', key: 'qNo', width: 10 },
      { header: 'Question', key: 'qText', width: 50 },
      { header: 'User Answer', key: 'userAnswer', width: 50 },
      { header: 'AI Feedback', key: 'aiFeedback', width: 60 },
      { header: 'Strengths', key: 'strengths', width: 40 },
      { header: 'Improvements', key: 'improvements', width: 40 },
      { header: 'Total Score', key: 'score', width: 12 },
      { header: 'Submitted At', key: 'submittedAt', width: 20 }
    ];
    allEvalMetrics.forEach(m => subjCols.splice(9, 0, { header: m.name, key: `m_${m.name}`, width: 15 }));
    subjSheet.columns = subjCols;
    applyStandardHeaderStyle(subjSheet);

    subjectiveResponses.forEach(r => {
      const u = userMap[r.userId.toString()] || {};
      const q = r.questionSnapshot || {};
      const rowData = {
        deptName: safe(u.department_name),
        userName: safe(u.name || u.username),
        userEmail: safe(u.email),
        qNo: safe(q.questionNum),
        qText: safe(q.question),
        userAnswer: safe(r.userAnswer),
        aiFeedback: safe(r.assessment?.feedback),
        strengths: Array.isArray(r.assessment?.strengths) ? r.assessment.strengths.join('\n') : safe(r.assessment?.strengths),
        improvements: Array.isArray(r.assessment?.improvements) ? r.assessment.improvements.join('\n') : safe(r.assessment?.improvements),
        score: r.assessment?.totalScore ?? 0,
        submittedAt: r.createdAt ? new Date(r.createdAt).toLocaleString() : '–'
      };
      allEvalMetrics.forEach(m => rowData[`m_${m.name}`] = getMetricScore(r.assessment?.scores, m.name));
      subjSheet.addRow(rowData);
    });
    applyTableFormatting(subjSheet);

    // --- Sheet 3: Level_Responses ---
    const levelSheet = workbook.addWorksheet('Level_Responses');
    const levelCols = [
      { header: 'Department', key: 'deptName', width: 22 },
      { header: 'Full Name', key: 'userName', width: 20 },
      { header: 'User Email', key: 'userEmail', width: 25 },
      { header: 'Level No.', key: 'levelNo', width: 10 },
      { header: 'Level Name', key: 'levelName', width: 20 },
      { header: 'Description', key: 'description', width: 50 },
      { header: 'Task', key: 'task', width: 50 },
      { header: 'User Answer', key: 'userAnswer', width: 50 },
      { header: 'AI Feedback', key: 'aiFeedback', width: 60 },
      { header: 'Strengths', key: 'strengths', width: 40 },
      { header: 'Improvements', key: 'improvements', width: 40 },
      { header: 'Score', key: 'score', width: 12 },
      { header: 'Submitted At', key: 'submittedAt', width: 20 }
    ];
    allEvalMetrics.forEach(m => levelCols.splice(11, 0, { header: m.name, key: `m_${m.name}`, width: 15 }));
    levelSheet.columns = levelCols;
    applyStandardHeaderStyle(levelSheet);

    levelResponses.forEach(r => {
      const u = userMap[r.userId.toString()] || {};
      const l = r.levelSnapshot || {};
      const rowData = {
        deptName: safe(u.department_name),
        userName: safe(u.name || u.username),
        userEmail: safe(u.email),
        levelNo: safe(l.levelNum),
        levelName: safe(l.levelName),
        description: safe(l.description),
        task: safe(l.task),
        userAnswer: safe(r.userAnswer),
        aiFeedback: safe(r.assessment?.feedback),
        strengths: Array.isArray(r.assessment?.strengths) ? r.assessment.strengths.join('\n') : safe(r.assessment?.strengths),
        improvements: Array.isArray(r.assessment?.improvements) ? r.assessment.improvements.join('\n') : safe(r.assessment?.improvements),
        score: r.assessment?.totalScore ?? 0,
        submittedAt: r.createdAt ? new Date(r.createdAt).toLocaleString() : '–'
      };
      allEvalMetrics.forEach(m => rowData[`m_${m.name}`] = getMetricScore(r.assessment?.scores, m.name));
      levelSheet.addRow(rowData);
    });
    applyTableFormatting(levelSheet);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Company_Report_${company_id}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error("Error exporting company report:", error);
    res.status(500).json({ success: false, message: "Failed to export company report", error: error.message });
  }
});

module.exports = router;
