const mongoose = require("mongoose");

const DepartmentSchema = new mongoose.Schema(
  {
    department_id: { type: String, required: true },
    department_name: { type: String, required: true },
  },
  { _id: false }
);

const CompanyAttachmentSchema = new mongoose.Schema(
  {
    company_id: { type: String, required: true },
    company_name: { type: String, required: true },
    departments: { type: [DepartmentSchema], default: [] },
  },
  { _id: false }
);

const FolderSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    area: {
      type: String,
      enum: ["mcq", "subjectivequestion", "level", "prompt"],
      required: true,
    },
    active: { type: Boolean, default: true },
    attachments: { type: [CompanyAttachmentSchema], default: [] },
    isMaster: { type: Boolean, default: false },
  },
  { timestamps: true }
);

FolderSchema.index(
  { name: 1, area: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);

module.exports = mongoose.model("Folder", FolderSchema);
