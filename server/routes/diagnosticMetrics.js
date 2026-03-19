const express = require('express');
const router = express.Router();
const DiagnosticMetric = require('../models/DiagnosticMetric');
const decodeValues = require('../middleware/decodeValues');

// Get all diagnostic metrics
router.get("/", decodeValues, async (req, res) => {
  try {
    const metrics = await DiagnosticMetric.find().sort({ createdAt: 1 });
    res.json(metrics);
  } catch (error) {
    console.error("❌ Error fetching diagnostic metrics:", error);
    res.status(500).json({ error: "Failed to fetch diagnostic metrics" });
  }
});

// Add a new diagnostic metric
router.post("/add", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can create metrics"
      });
    }

    const { name, description, dimensions } = req.body;

    if (!name || !description || !dimensions)
      return res.status(400).json({ error: "Name, description and dimensions are required" });

    const existing = await DiagnosticMetric.findOne({ name: name.trim() });
    if (existing)
      return res.status(409).json({ error: "A metric with this name already exists" });

    const metric = new DiagnosticMetric({
      name: name.trim(),
      description: description.trim(),
      dimensions: dimensions.trim(),
    });

    await metric.save();
    res.status(201).json(metric);

  } catch (error) {
    console.error("❌ Error adding diagnostic metric:", error);
    res.status(500).json({ error: "Failed to add diagnostic metric" });
  }
});

// Edit a diagnostic metric
router.put("/:id", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can update metrics"
      });
    }

    const { id } = req.params;
    const { name, description, dimensions } = req.body;

    const updated = await DiagnosticMetric.findByIdAndUpdate(
      id,
      {
        ...(name && { name: name.trim() }),
        ...(description && { description: description.trim() }),
        ...(dimensions && { dimensions: dimensions.trim() }),
      },
      { new: true, runValidators: true }
    );

    if (!updated)
      return res.status(404).json({ error: "Metric not found" });

    res.json(updated);

  } catch (error) {
    console.error("❌ Error updating diagnostic metric:", error);
    res.status(500).json({ error: "Failed to update diagnostic metric" });
  }
});

// Delete a diagnostic metric
router.delete("/:id", decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can delete metrics"
      });
    }

    const { id } = req.params;
    const deleted = await DiagnosticMetric.findByIdAndDelete(id);

    if (!deleted)
      return res.status(404).json({ error: "Metric not found" });

    res.json({ message: "Metric deleted successfully" });

  } catch (error) {
    console.error("❌ Error deleting diagnostic metric:", error);
    res.status(500).json({ error: "Failed to delete diagnostic metric" });
  }
});

module.exports = router;
