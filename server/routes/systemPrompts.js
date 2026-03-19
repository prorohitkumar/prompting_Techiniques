const express = require("express");
const router = express.Router();
const SystemPrompt = require("../models/SystemPrompt");
const SubjectiveQuestion = require("../models/SubjectiveQuestion");
const Level = require("../models/Level");
const decodeValues = require("../middleware/decodeValues");

// Get all system prompts (optionally filter by folder)
router.get("/", decodeValues, async (req, res) => {
  try {
    const { folder } = req.query;
    const filter = {};

    if (folder) filter.folder = folder;

    const prompts = await SystemPrompt.find(filter).sort({ createdAt: -1 });
    res.json(prompts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get a single system prompt by ID
router.get("/:id", decodeValues, async (req, res) => {
  try {
    const prompt = await SystemPrompt.findById(req.params.id);
    if (!prompt) return res.status(404).json({ error: "Prompt not found" });
    res.json(prompt);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new system prompt
router.post("/", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can create system prompts"
      });
    }

    const { title, description, prevalidationContent, content, folder } = req.body;

    const newPrompt = new SystemPrompt({
      title,
      description,
      prevalidationContent,
      content,
      folder,
    });

    const savedPrompt = await newPrompt.save();
    res.status(201).json(savedPrompt);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update a system prompt by ID
router.put("/:id", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can update system prompts"
      });
    }

    const { title, description, prevalidationContent, content, folder } = req.body;

    const updatedPrompt = await SystemPrompt.findByIdAndUpdate(
      req.params.id,
      { title, description, prevalidationContent, content, folder },
      { new: true, runValidators: true }
    );

    if (!updatedPrompt)
      return res.status(404).json({ error: "Prompt not found" });
    res.json(updatedPrompt);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete a system prompt by ID
router.delete("/:id", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can delete system prompts"
      });
    }

    const deletedPrompt = await SystemPrompt.findByIdAndDelete(req.params.id);
    if (!deletedPrompt)
      return res.status(404).json({ error: "Prompt not found" });

    // Set systemPrompt=null for all questions referencing this prompt
    await SubjectiveQuestion.updateMany(
      { systemPrompt: req.params.id },
      { $set: { systemPrompt: null } }
    );

    // Set systemPrompt=null for all levels referencing this prompt
    await Level.updateMany(
      { systemPrompt: req.params.id },
      { $set: { systemPrompt: null } }
    );

    res.json({
      message: "Prompt permanently deleted and references removed from questions and levels"
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
