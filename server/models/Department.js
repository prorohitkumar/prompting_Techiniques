const mongoose = require('mongoose');

const DepartmentSchema = new mongoose.Schema({
  department_id: {
    type: String,
    required: true,
    unique: true,
  },
  department_name: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

module.exports = mongoose.model('Department', DepartmentSchema);
