const express = require('express');
const router = express.Router();
const EvaluationMetric = require('../models/EvaluationMetric');
const decodeValues = require('../middleware/decodeValues');

// Get all metrics
router.get("/", decodeValues, async (req, res) => {
  try {
    // Optional query filter: ?category=required|optional
    const { category } = req.query;
    const filter = category ? { category } : {};

    const metrics = await EvaluationMetric.find(filter).sort({ createdAt: 1 });
    res.json(metrics);
  } catch (error) {
    console.error("❌ Error fetching metrics:", error);
    res.status(500).json({ error: "Failed to fetch metrics" });
  }
});

// Add a new metric
router.post("/add", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can create metrics"
      });
    }

    const { name, description, category } = req.body;

    if (!name || !description)
      return res.status(400).json({ error: "Name and description are required" });

    if (category && !['required', 'optional'].includes(category)) {
      return res.status(400).json({ error: "Invalid category. Must be 'required' or 'optional'" });
    }

    const existing = await EvaluationMetric.findOne({ name: name.trim() });
    if (existing)
      return res.status(409).json({ error: "A metric with this name already exists" });

    const metric = new EvaluationMetric({
      name: name.trim(),
      description: description.trim(),
      category: category || 'optional',
    });

    await metric.save();
    res.status(201).json(metric);

  } catch (error) {
    console.error("❌ Error adding metric:", error);
    res.status(500).json({ error: "Failed to add metric" });
  }
});

// Edit a metric
router.put("/:id", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can update metrics"
      });
    }

    const { id } = req.params;
    const { name, description, category } = req.body;

    if (category && !['required', 'optional'].includes(category)) {
      return res.status(400).json({ error: "Invalid category. Must be 'required' or 'optional'" });
    }

    const updated = await EvaluationMetric.findByIdAndUpdate(
      id,
      {
        ...(name && { name: name.trim() }),
        ...(description && { description: description.trim() }),
        ...(category && { category }),
      },
      { new: true, runValidators: true }
    );

    if (!updated)
      return res.status(404).json({ error: "Metric not found" });

    res.json(updated);

  } catch (error) {
    console.error("❌ Error updating metric:", error);
    res.status(500).json({ error: "Failed to update metric" });
  }
});

// Delete a metric
router.delete("/:id", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can delete metrics"
      });
    }

    const { id } = req.params;
    const deleted = await EvaluationMetric.findByIdAndDelete(id);

    if (!deleted)
      return res.status(404).json({ error: "Metric not found" });

    res.json({ message: "Metric deleted successfully" });

  } catch (error) {
    console.error("❌ Error deleting metric:", error);
    res.status(500).json({ error: "Failed to delete metric" });
  }
});

module.exports = router;
