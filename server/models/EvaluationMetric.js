const mongoose = require('mongoose');

const evaluationMetricSchema = new mongoose.Schema({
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
    category: {
        type: String,
        enum: ['required', 'optional'], // restricts values
        default: 'optional',            // default value if not provided
        required: [true, "Metric category is required"], // enforce field
    }
}, { timestamps: true });

module.exports = mongoose.model('EvaluationMetric', evaluationMetricSchema);
