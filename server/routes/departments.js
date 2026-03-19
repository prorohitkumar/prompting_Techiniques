const express = require('express');
const router = express.Router();
const Department = require('../models/Department');
const decodeValues = require('../middleware/decodeValues');

// Get department(s)
router.get('/', decodeValues, async (req, res) => {
  const { id } = req.query;

  try {
    if (id) {
      const department = await Department.findOne({ department_id: id });
      if (!department) return res.status(404).json({ success: false, message: 'Department not found', departmentId: id });
      return res.json({ success: true, department });
    }

    const departments = await Department.find();
    res.json({ success: true, departments });
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch department(s)',
      error: error.message,
      stack: error.stack
    });
  }
});
// Create one or many departments
router.post('/', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can create departments"
      });
    }

    const payload = Array.isArray(req.body) ? req.body : [req.body];

    const departments = await Department.insertMany(payload, { ordered: false });

    res.status(201).json({ success: true, departments });
  } catch (error) {
    console.error('Error creating department(s):', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create department(s)',
      error: error.message,
      stack: error.stack
    });
  }
});

// Update one or many departments
router.put('/', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can update departments"
      });
    }

    const updates = Array.isArray(req.body) ? req.body : [req.body];

    const departmentIds = updates.map(u => u.department_id);
    const existingDepartments = await Department.find({ department_id: { $in: departmentIds } });
    const existingDeptIds = new Set(existingDepartments.map(d => d.department_id));
    const missingDepts = departmentIds.filter(id => !existingDeptIds.has(id));

    if (missingDepts.length > 0) {
      return res.status(404).json({
        success: false,
        message: `Update failed. The following department ID(s) do not exist: ${missingDepts.join(', ')}`,
        missingDepts
      });
    }

    // each item: { department_id, ...fieldsToUpdate }
    const bulkOps = updates.map(item => ({
      updateOne: {
        filter: { department_id: item.department_id },
        update: { $set: item },
        upsert: false
      }
    }));

    const result = await Department.bulkWrite(bulkOps, { ordered: false });

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "No departments were updated as the provided IDs did not match any records.",
        result
      });
    }

    res.json({
      success: true,
      message: `Successfully updated ${result.modifiedCount} department(s).`,
      result
    });
  } catch (error) {
    console.error('Error updating department(s):', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update department(s)',
      error: error.message,
      stack: error.stack
    });
  }
});

// Delete one or many departments
router.delete('/', decodeValues, async (req, res) => {
  try {
    if (req.role !== '5up3radm1n') {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only superadmins can delete departments"
      });
    }

    const ids = Array.isArray(req.body.ids) ? req.body.ids : [req.body.ids];

    if (!ids || !ids.length)
      return res.status(400).json({ success: false, message: 'ids array is required in body' });

    const result = await Department.deleteMany({ department_id: { $in: ids } });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Deletion failed. No departments found with the provided IDs.",
        departmentIds: ids
      });
    }

    res.json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} department(s).`,
      deletedCount: result.deletedCount,
      departmentIds: ids
    });
  } catch (error) {
    console.error('Error deleting department(s):', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete department(s)',
      error: error.message,
      stack: error.stack
    });
  }
});

module.exports = router;
