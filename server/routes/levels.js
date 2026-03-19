const express = require('express');
const router = express.Router();
const Level = require('../models/Level');
const Folder = require('../models/Folder');
const mongoose = require('mongoose');
const Image = require('../models/Image');
const crypto = require("crypto");
const decodeValues = require('../middleware/decodeValues');

const resequenceLevels = async (folderId) => {
  if (!folderId) return;
  // Only resequence regular levels (levelNum > 0), preserve Level 0
  const levels = await Level.find({ folder: folderId, levelNum: { $gt: 0 } }).sort({ levelNum: 1, createdAt: 1 });
  for (let i = 0; i < levels.length; i++) {
    const targetNum = i + 1;
    if (levels[i].levelNum !== targetNum) {
      await Level.findByIdAndUpdate(levels[i]._id, { levelNum: targetNum });
    }
  }
};

function getImageHash(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

async function cleanupImageIfUnreferenced(imageId) {
  const id = new mongoose.Types.ObjectId(imageId);

  // Check both image and charIcon fields
  const levelCount = await Level.countDocuments({
    $or: [{ image: id }, { charIcon: id }]
  });
  const responseCount = await mongoose
    .model('LevelResponse')
    .countDocuments({ 'levelSnapshot.image.id': id });

  if (levelCount === 0 && responseCount === 0) {
    await Image.deleteOne({ _id: id });
  }
}

// Get all levels (with optional folder/company/department filters)
router.get("/", decodeValues, async (req, res) => {
  try {
    const { folder, active, companyId, departmentId } = req.query;

    // --- Folder filter: only "level" folders ---
    const folderFilter = { area: "level" };

    // If active query is provided as "all", we don't filter folder.active.
    // Otherwise, we default to active:true for folders unless explicitly requested.
    if (typeof active !== "undefined" && active !== "all") {
      folderFilter.active = active === "true";
    }

    if (folder) {
      folderFilter._id = folder;
    }

    // --- Attachments filter (build ONE $elemMatch) ---
    if (companyId && departmentId) {
      // specific company + specific department inside that company
      folderFilter.attachments = {
        $elemMatch: {
          company_id: String(companyId),
          departments: { $elemMatch: { department_id: String(departmentId) } },
        },
      };
    } else if (companyId) {
      if (companyId === 'null') {
        folderFilter.attachments = { $size: 0 };
      } else {
        folderFilter.attachments = {
          $elemMatch: { company_id: String(companyId) },
        };
      }
    } else if (departmentId) {
      if (departmentId === 'null') {
        folderFilter.$or = [
          { attachments: { $size: 0 } },
          { "attachments.departments": { $size: 0 } }
        ];
      } else {
        folderFilter.attachments = {
          $elemMatch: {
            departments: { $elemMatch: { department_id: String(departmentId) } },
          },
        };
      }
    }
    // else: no attachments filter → all active level folders

    // --- Fetch eligible folders ---
    const eligibleFolders = await Folder.find(folderFilter)
      .select("_id name active area")
      .lean();

    const folderIds = eligibleFolders.map((f) => f._id);
    if (!folderIds.length) return res.json([]);

    // --- If a single folder is requested, ensure Level 0 exists ---
    if (folder && folderIds.length === 1 && eligibleFolders[0].area === 'level') {
      const intro = await Level.findOne({ folder: folderIds[0], levelNum: 0 });
      if (!intro) {
        console.log(`[Sync] Level 0 missing for folder ${folderIds[0]}. Creating one...`);
        const fName = eligibleFolders[0].name;
        await Level.create({
          levelNum: 0,
          levelName: `${fName}`,
          description: `Welcome to ${fName}. Enter your subtitle here...`,
          tag: "Initialize",
          folder: folderIds[0],
          active: true,
          task: "N/A (Intro Level)"
        });
      }
    }

    const levelFilter = {
      folder: { $in: folderIds },
    };

    if (typeof active !== "undefined" && active !== "all") {
      levelFilter.active = active === "true";
    }

    if (active === "all") {
      // return all levels
    } else if (typeof active !== "undefined") {
      levelFilter.active = active === "true";
    } else {
      levelFilter.active = true;
    }

    const levels = await Level.find(levelFilter)
      .sort({ levelNum: 1 })
      .lean();

    const folderMap = Object.fromEntries(
      eligibleFolders.map((f) => [f._id.toString(), f])
    );

    // If a folder is inactive (we already enforced active: true), nothing to flip.
    // Still enrich with folderName for convenience.
    const result = levels.map((l) => {
      const f = folderMap[l.folder?.toString()];
      return {
        ...l,
        folderName: f?.name || "Uncategorized",
      };
    });

    res.json(result);
  } catch (error) {
    console.error("Error fetching levels:", error);
    res.status(500).json({ error: "Failed to fetch levels" });
  }
});

// Get all levels' IDs, optionally filtered by active=true/false and exclude levels whose folders are inactive by default
router.get("/id", decodeValues, async (req, res) => {
  try {
    const { folder, active, companyId, departmentId } = req.query;

    // --- Step 1: Start with base folder filter ---
    const folderFilter = { area: "level" };
    if (typeof active !== "undefined" && active !== "all") {
      folderFilter.active = active === "true";
    }
    if (folder) {
      folderFilter._id = folder;
    }

    // --- Step 2: Add attachment filters ---
    if (companyId && departmentId) {
      // both company and department
      folderFilter.attachments = {
        $elemMatch: {
          company_id: String(companyId),
          departments: { $elemMatch: { department_id: String(departmentId) } },
        },
      };
    } else if (companyId) {
      // only company
      folderFilter.attachments = {
        $elemMatch: { company_id: String(companyId) },
      };
    } else if (departmentId) {
      // only department
      folderFilter.attachments = {
        $elemMatch: { departments: { $elemMatch: { department_id: String(departmentId) } } },
      };
    }

    // --- Step 3: Get all eligible active folders ---
    const activeLevelFolders = await Folder.find(folderFilter).select("_id name").lean();
    if (!activeLevelFolders.length) return res.json([]);

    const activeFolderIds = activeLevelFolders.map((f) => f._id.toString());

    // --- Step 4: Level filter ---
    const levelFilter = {
      folder: { $in: activeFolderIds },
    };
    if (typeof active !== "undefined" && active !== "all") {
      levelFilter.active = active === "true";
    }

    // --- Step 5: Fetch levels ---
    const levels = await Level.find(levelFilter)
      .select("_id levelNum folder")
      .lean();

    // --- Step 6: Map folder names ---
    const folderMap = Object.fromEntries(
      activeLevelFolders.map((f) => [f._id.toString(), f.name])
    );

    const levelsWithFolderName = levels.map((l) => ({
      _id: l._id,
      levelNum: l.levelNum,
      folderName: folderMap[l.folder?.toString()] || "Uncategorized",
    }));

    res.status(200).json(levelsWithFolderName);
  } catch (error) {
    console.error("Error fetching level IDs:", error);
    res.status(500).json({ message: error.message });
  }
});

// Get a single level by ID
router.get('/:id', decodeValues, async (req, res) => {
  try {
    const level = await Level.findById(req.params.id)
    if (!level) return res.status(404).json({ message: 'Level not found' });
    res.status(200).json(level);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/add", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can create levels"
      });
    }

    const { levelName, description, task, tag, image, charIcon, folder } = req.body;

    if (!levelName || !description || !folder) {
      return res.status(400).json({ message: "Missing required fields: levelName, description, and folder are mandatory." });
    }

    // Auto-calculate NEXT level number (Level 0 is created by folder creation/sync)
    const lastLevel = await Level.findOne({ folder }).sort({ levelNum: -1 }).lean();
    const finalLevelNum = (lastLevel?.levelNum || 0) + 1;

    const processImage = async (imgData) => {
      if (!imgData || typeof imgData !== "string" || !imgData.startsWith("data:image")) return null;
      const matches = imgData.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.*)$/);
      if (!matches) return null;
      const mimeType = matches[1];
      const base64Data = matches[2];
      const buffer = Buffer.from(base64Data, "base64");
      const hash = getImageHash(buffer);
      const existingImg = await Image.findOne({ hash });
      if (existingImg) return existingImg._id;
      const saved = await Image.create({ data: base64Data, mimeType, hash });
      return saved._id;
    };

    const imageId = await processImage(image);
    const charIconId = await processImage(charIcon);

    const newLevel = await Level.create({
      levelNum: finalLevelNum,
      levelName,
      description,
      task,
      tag,
      image: imageId,
      charIcon: charIconId,
      folder,
      active: req.body.active ?? true,
    });

    res.status(201).json(newLevel);
  } catch (error) {
    console.error("Error creating level:", error);
    res.status(500).json({ message: error.message });
  }
});

// Get level image by ID
router.get('/image/:id', decodeValues, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid image ID format' });
    }

    const img = await Image.findById(id).lean();
    if (!img) return res.status(404).json({ message: 'Image not found' });

    res.json({
      _id: id,
      mimeType: img.mimeType,
      data: img.data, // base64 string
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve image' });
  }
});

// List all images
router.get('/images/all', decodeValues, async (req, res) => {
  try {
    const images = await Image.find({}).sort({ createdAt: -1 }).lean();

    if (!images.length) {
      return res.status(404).json({ message: 'No images found' });
    }

    res.json({
      count: images.length,
      images: images.map(i => ({
        _id: i._id,
        mimeType: i.mimeType,
        createdAt: i.createdAt,
        url: `/api/levels/image/${i._id}`,
      }))
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to list images' });
  }
});

// Update a level
router.put('/:id', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can update levels"
      });
    }

    const { image, charIcon, levelNum, ...rest } = req.body; // Explicitly pluck out levelNum to prevent manual edits
    const level = await Level.findById(req.params.id);
    if (!level) return res.status(404).json({ message: 'Level not found' });

    const processImage = async (imgData, currentId) => {
      if (typeof imgData === 'string' && imgData.startsWith('data:image')) {
        const matches = imgData.match(/^data:(.+);base64,(.+)$/);
        if (matches) {
          const mimeType = matches[1];
          const base64Data = matches[2];
          const buffer = Buffer.from(base64Data, 'base64');
          const hash = getImageHash(buffer);
          const existingImg = await Image.findOne({ hash });
          if (existingImg) return existingImg._id;
          const saved = await Image.create({ data: base64Data, mimeType, hash });
          return saved._id;
        }
      } else if (imgData === '' || imgData === null) {
        return null;
      }
      return currentId;
    };

    const newImageId = await processImage(image, level.image);
    const newCharIconId = await processImage(charIcon, level.charIcon);

    const updated = await Level.findByIdAndUpdate(
      req.params.id,
      { ...rest, image: newImageId, charIcon: newCharIconId },
      { new: true, runValidators: true }
    );

    // If folder changed, resequence both
    if (rest.folder && rest.folder.toString() !== level.folder.toString()) {
      await resequenceLevels(level.folder);
      await resequenceLevels(rest.folder);
    }

    res.json({ success: true, level: updated });
  } catch (err) {
    console.error("Failed to update level:", err);
    res.status(500).json({ message: 'Failed to update level' });
  }
});

// Delete level (with image cleanup)
router.delete('/:id', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can delete levels"
      });
    }

    const level = await Level.findById(req.params.id);
    if (!level) return res.status(404).json({ message: 'Level not found' });

    if (level.levelNum === 0) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Intro levels (Level 0) cannot be deleted as they are mandatory for game display."
      });
    }

    await Level.findByIdAndDelete(req.params.id);
    await resequenceLevels(level.folder);

    res.json({ success: true, message: 'Level deleted successfully and numbering updated' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete level' });
  }
});

// Delete an image by ID
// - If no other Level or Response references the image → unlink from all and delete file
// - If other Levels or Responses still reference → unlink only from the provided levelId, keep file
router.delete('/image/:id', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can delete images"
      });
    }

    const { id } = req.params;
    const { levelId } = req.query;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid image ID format' });
    }

    const imageId = new mongoose.Types.ObjectId(id);

    // Check references in both image and charIcon fields
    const levelsUsingImage = await Level.find({
      $or: [{ image: imageId }, { charIcon: imageId }]
    }, '_id').lean();
    const levelCount = levelsUsingImage.length;

    const responseCount = await mongoose
      .model('LevelResponse')
      .countDocuments({ 'levelSnapshot.image.id': imageId });

    // CASE 1: Not referenced anywhere → delete
    if (levelCount === 0 && responseCount === 0) {
      await Image.deleteOne({ _id: imageId });
      return res.json({
        success: true,
        action: 'deleted',
        message: `Image ${id} deleted successfully (no references).`
      });
    }

    // CASE 2: Shared → unlink only from provided level
    if (levelCount > 1 || responseCount > 0) {
      if (levelId) {
        // Unlink from both possible fields
        await Level.updateOne(
          { _id: levelId },
          { $set: { image: null, charIcon: null } },
          { $pull: {} }
        );

        // Targeted cleanup based on actual usage
        await Level.updateOne(
          { _id: levelId, image: imageId },
          { $set: { image: null } }
        );
        await Level.updateOne(
          { _id: levelId, charIcon: imageId },
          { $set: { charIcon: null } }
        );

        await cleanupImageIfUnreferenced(imageId);
        return res.json({
          success: true,
          action: 'unlinked',
          message: `Image unlinked from Level ${levelId}, kept because still referenced.`
        });
      }

      // No levelId → unlink ALL and delete
      await Level.updateMany(
        { image: imageId },
        { $set: { image: null } }
      );
      await cleanupImageIfUnreferenced(imageId);

      return res.json({
        success: true,
        action: 'unlinked-and-deleted',
        message: `Image unlinked from all levels and deleted.`
      });
    }

    // CASE 3: Referenced by exactly one level
    if (levelCount === 1 && responseCount === 0) {
      const onlyLevelId = levelsUsingImage[0]._id;

      // Unlink from whatever field matches
      await Level.updateOne(
        { _id: onlyLevelId, image: imageId },
        { $set: { image: null } }
      );
      await Level.updateOne(
        { _id: onlyLevelId, charIcon: imageId },
        { $set: { charIcon: null } }
      );

      await Image.deleteOne({ _id: imageId });

      return res.json({
        success: true,
        action: 'unlinked-and-deleted',
        message: `Image deleted and unlinked from its only Level.`
      });
    }

    return res.json({
      success: true,
      action: 'noop',
      message: 'No action needed.'
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete or unlink image' });
  }
});

// Bulk attach or detach a system prompt to multiple levels
router.post('/attach-system-prompt', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can attach system prompts to levels"
      });
    }

    const { systemPromptId, levelIds } = req.body;

    if (!Array.isArray(levelIds) || levelIds.length === 0) {
      return res.status(400).json({ error: 'levelIds[] is required' });
    }

    // Find all affected levels
    const levels = await Level.find({ _id: { $in: levelIds } });
    const overwritten = [];
    const attached = [];
    const detached = [];

    for (const lvl of levels) {
      if (systemPromptId && lvl.systemPrompt && String(lvl.systemPrompt) !== String(systemPromptId)) {
        overwritten.push(lvl._id);
      }
      if (systemPromptId && !lvl.systemPrompt) {
        attached.push(lvl._id);
      }
      if (!systemPromptId && lvl.systemPrompt) {
        detached.push(lvl._id);
      }
    }

    // Overwrite or detach systemPrompt for all
    const result = await Level.updateMany(
      { _id: { $in: levelIds } },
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
    console.error('❌ Failed to bulk attach/detach system prompt for levels:', error);
    res.status(500).json({
      error: 'Failed to bulk attach/detach system prompt',
      details: error.message
    });
  }
});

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
    const items = await Level.find({ _id: { $in: orders.map(o => o.id) } }).select('folder').lean();
    const folderIds = [...new Set(items.map(i => i.folder.toString()))];

    // 1. Move ALL levels in these folders to a very high range to clear the track
    await Level.updateMany(
      { folder: { $in: folderIds } },
      { $inc: { levelNum: 100000 } }
    );

    // 2. Apply requested orders
    const ops = orders.map(item => ({
      updateOne: {
        filter: { _id: item.id },
        update: { $set: { levelNum: item.levelNum } }
      }
    }));

    await Level.bulkWrite(ops);

    // 3. For any levels in these folders that WEREN'T in the orders array, 
    // resequence them to follow the ordered ones
    for (const fId of folderIds) {
      const remaining = await Level.find({
        folder: fId,
        levelNum: { $gt: 50000 } // Still in high range
      }).sort({ levelNum: 1 });

      if (remaining.length > 0) {
        const lastOrdered = await Level.findOne({ folder: fId, levelNum: { $lt: 50000 } })
          .sort({ levelNum: -1 })
          .lean();

        let nextPos = (lastOrdered?.levelNum || 0) + 1;
        for (const rem of remaining) {
          await Level.findByIdAndUpdate(rem._id, { levelNum: nextPos++ });
        }
      }
    }

    res.json({ success: true, message: "Order updated successfully" });
  } catch (error) {
    console.error("Error reordering levels:", error);
    res.status(500).json({ error: "Failed to reorder levels", details: error.message });
  }
});

module.exports = router;
