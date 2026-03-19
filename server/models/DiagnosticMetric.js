const mongoose = require('mongoose');

const diagnosticMetricSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Metric name is required"],
        trim: true,
        unique: true,
    },
    description: {
        type: String,
        required: [true, "Metric description is required"],
        trim: true,
    },
    dimensions: {
        type: String,
        required: [true, "Dimension is required"],
        trim: true,
    }
}, { timestamps: true });

module.exports = mongoose.model('DiagnosticMetric', diagnosticMetricSchema);
