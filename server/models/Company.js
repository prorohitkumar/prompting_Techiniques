const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
    company_id: { type: String, required: true, unique: true },
    company_name: { type: String, required: true },
    departments: [{ type: Number }],
}, { timestamps: true });

module.exports = mongoose.model('Company', companySchema);
