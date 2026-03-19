const express = require('express');
const router = express.Router();
const Folder = require('../models/Folder');
const MCQQuestion = require('../models/MCQQuestion');
const SubjectiveQuestion = require('../models/SubjectiveQuestion');
const Level = require('../models/Level');
const mongoose = require('mongoose');
const SystemPrompt = require('../models/SystemPrompt');
const decodeValues = require('../middleware/decodeValues');

// Get all folders, optionally filter by area, active, company and department
router.get('/', decodeValues, async (req, res) => {
  try {
    let { area, active, companyId, departmentId } = req.query;
    let filter = {};

    if (area) {
      const areas = area.split(',').map(a => a.trim()).filter(Boolean);
      filter.area = areas.length > 1 ? { $in: areas } : areas[0];
    }

    if (typeof active !== 'undefined') {
      if (active !== 'all') {
        filter.active = active === 'true';
      }
    }

    // filter by company/department
    if (companyId && departmentId) {
      filter.attachments = {
        $elemMatch: {
          company_id: String(companyId),
          departments: { $elemMatch: { department_id: String(departmentId) } },
        },
      };
    } else if (companyId) {
      if (companyId === 'null') {
        filter.attachments = { $size: 0 };
      } else {
        filter.attachments = {
          $elemMatch: { company_id: String(companyId) },
        };
      }
    } else if (departmentId) {
      if (departmentId === 'null') {
        filter.$or = [
          { attachments: { $size: 0 } },
          { "attachments.departments": { $size: 0 } }
        ];
      } else {
        filter.attachments = {
          $elemMatch: {
            departments: { $elemMatch: { department_id: String(departmentId) } },
          },
        };
      }
    }

    let folders = await Folder.find(filter).lean();

    // If fetching level folders, attach intro level details for better titles
    const isLevel = area === 'level' || (Array.isArray(filter.area) && (filter.area.includes('level') || filter.area.$in?.includes('level')));
    if (isLevel) {
      const folderIds = folders.map(f => f._id);
      const intros = await Level.find({ folder: { $in: folderIds }, levelNum: 0 }).lean();
      folders = folders.map(f => {
        const intro = intros.find(l => String(l.folder) === String(f._id));
        return { ...f, intro };
      });
    }

    // If fetching MCQ folders, ensure a "Master Category" exists
    if (area === 'mcq' || (Array.isArray(filter.area) && filter.area.includes('mcq'))) {
      const masterMCQ = await Folder.findOne({ area: 'mcq', isMaster: true });
      if (!masterMCQ) {
        const newMaster = await Folder.create({
          name: "Master MCQ Repository",
          description: "This category contains all master MCQ questions.",
          area: "mcq",
          isMaster: true,
          active: true
        });
        folders.push({ ...newMaster.toObject(), intro: null });
      }
    }

    res.json(folders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get a single folder by ID
router.get('/:id', decodeValues, async (req, res) => {
  try {
    const folder = await Folder.findById(req.params.id);
    if (!folder) return res.status(404).json({ error: 'Folder not found' });
    res.json(folder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new folder
router.post('/', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can create folders"
      });
    }

    const { name, description, area, active, attachments = [] } = req.body;

    if (!Array.isArray(attachments)) {
      return res.status(400).json({ error: 'Attachments must be an array' });
    }

    const cleanAttachments = attachments
      .filter(a => a && a.company_id && a.company_name)
      .map(a => ({
        company_id: String(a.company_id),
        company_name: String(a.company_name),
        departments: (a.departments || [])
          .filter(o => o && o.department_id && o.department_name)
          .map(o => ({
            department_id: String(o.department_id),
            department_name: String(o.department_name),
          })),
      }));

    const newFolder = await Folder.create({
      name,
      description,
      area,
      active: active ?? true,
      attachments: cleanAttachments,
    });

    // --- Auto-create Level 0 for Game folders ---
    if (area === 'level') {
      try {
        await Level.create({
          levelNum: 0,
          levelName: `${name}`,
          description: `Welcome to ${name}. Enter your subtitle here...`,
          tag: "Initialize",
          folder: newFolder._id,
          active: true,
          task: "N/A (Intro Level)"
        });
      } catch (err) {
        console.error("Failed to auto-create Level 0:", err);
      }
    }

    res.status(201).json(newFolder);
  } catch (err) {
    console.error('Error creating folder:', err);
    res.status(400).json({ error: err.message });
  }
});

// Update a folder by ID
router.put("/:id", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can update folders"
      });
    }

    const { area, active, attachments, name, description } = req.body;

    if (typeof area !== "undefined" &&
      !["mcq", "subjectivequestion", "level", "prompt"].includes(area)) {
      return res.status(400).json({ error: "Invalid area" });
    }

    const updateDoc = {};

    if (typeof name !== "undefined") updateDoc.name = name;
    if (typeof description !== "undefined") updateDoc.description = description;
    if (typeof area !== "undefined") updateDoc.area = area;
    if (typeof active !== "undefined") updateDoc.active = !!active;

    // Only touch attachments if client sent them
    if (typeof attachments !== "undefined") {
      if (!Array.isArray(attachments)) {
        return res.status(400).json({ error: "Attachments must be an array" });
      }
      const formattedAttachments = attachments
        .filter(a => a && a.company_id && a.company_name)
        .map(a => ({
          company_id: String(a.company_id),
          company_name: String(a.company_name),
          departments: (a.departments || [])
            .filter(o => o && o.department_id && o.department_name)
            .map(o => ({
              department_id: String(o.department_id),
              department_name: String(o.department_name),
            })),
        }));
      updateDoc.attachments = formattedAttachments;
    }

    const updated = await Folder.findByIdAndUpdate(
      req.params.id,
      { $set: updateDoc },
      { new: true, runValidators: true }
    );

    if (!updated) return res.status(404).json({ error: "Folder not found" });
    res.json(updated);
  } catch (err) {
    console.error("Error updating folder:", err);
    res.status(400).json({ error: err.message });
  }
});

// Delete a folder by ID (with full cascade cleanup)
router.delete('/:id', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can delete folders"
      });
    }

    const folder = await Folder.findById(req.params.id);
    if (!folder) return res.status(404).json({ error: 'Folder not found' });

    if (folder.isMaster) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Master categories cannot be deleted."
      });
    }

    // === Cascade delete based on folder area ===
    switch (folder.area) {
      case 'mcq':
        await MCQQuestion.deleteMany({ folder: folder._id });
        break;

      case 'subjectivequestion':
        await SubjectiveQuestion.deleteMany({ folder: folder._id });
        break;

      case 'level': {
        const levels = await Level.find({ folder: folder._id });

        for (const level of levels) {
          if (level.image && mongoose.Types.ObjectId.isValid(level.image)) {
            const imageId = new mongoose.Types.ObjectId(level.image);

            // Count references
            const levelsUsingImage = await Level.find({ image: imageId }, '_id').lean();
            const levelCount = levelsUsingImage.length;

            const responseCount = await mongoose
              .model('LevelResponse')
              .countDocuments({ 'levelSnapshot.image.id': imageId });

            // CASE 1: Shared image → unlink only
            if (levelCount > 1 || responseCount > 0) {
              await Level.updateOne(
                { _id: level._id },
                { $set: { image: null } }
              );
            }
            // CASE 2: Only this level uses it → delete Image doc
            else if (levelCount === 1 && responseCount === 0) {
              await Level.updateOne(
                { _id: level._id },
                { $set: { image: null } }
              );
              await mongoose.model('Image').deleteOne({ _id: imageId });
            }
            // CASE 3: No references → delete Image doc
            else if (levelCount === 0 && responseCount === 0) {
              await mongoose.model('Image').deleteOne({ _id: imageId });
            }
          }

          // Delete the level itself
          await Level.findByIdAndDelete(level._id);
        }
        break;
      }

      case 'prompt': {
        const prompts = await SystemPrompt.find({ folder: folder._id });
        const promptIds = prompts.map(p => p._id);

        await SubjectiveQuestion.updateMany(
          { systemPrompt: { $in: promptIds } },
          { $set: { systemPrompt: null } }
        );

        await Level.updateMany(
          { systemPrompt: { $in: promptIds } },
          { $set: { systemPrompt: null } }
        );

        await SystemPrompt.deleteMany({ _id: { $in: promptIds } });
        break;
      }

      default:
        break;
    }

    // Delete the folder itself
    await Folder.findByIdAndDelete(folder._id);

    res.json({
      message: `Folder and related ${folder.area} items deleted successfully.`,
    });
  } catch (error) {
    console.error('Error deleting folder and related data:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
