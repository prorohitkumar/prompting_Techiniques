import { motion, AnimatePresence } from "framer-motion";
import { X, AlertTriangle } from "lucide-react";
import { themeColors } from "../../../../constant/themeColors.js";
import CancelButton from "../../../ui/CancelButton.jsx";
import Button from "../../../ui/Button.jsx";
import { useState, useEffect, useMemo } from "react";
import api from "../../../../services/api.js";
import { apiEndpoints } from "../../../../apiEndpoints.js";
import StatusCheckbox from "../../../ui/StatusCheckbox.jsx";

export default function FolderEditPopUp({
  area,
  open,
  onClose,
  onSubmit,
  folder,
  setFolder,
  loading = false,
  error = null,
  darkMode = false,
  type = "Folders",
  createOrEdit = "Create",
}) {
  const modalBg = themeColors.modal[darkMode ? "dark" : "light"];
  const closeBtn = themeColors.closeBtn[darkMode ? "dark" : "light"];
  const isPrompt = area === "prompt";
  const [companies, setCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [showValidationError, setShowValidationError] = useState(false);
  const [selected, setSelected] = useState({}); // { companyId: Set(departmentIds) }

  // --- CLEAR on close ---
  useEffect(() => {
    if (isPrompt) return;
    if (!open) setSelected({});
  }, [open, isPrompt]);

  // --- PREFILL on open ---
  useEffect(() => {
    if (isPrompt || !open || !folder) return;

    let pre = {};
    const atts = Array.isArray(folder.attachments) ? folder.attachments : [];
    for (const a of atts) {
      if (!a?.company_id) continue;
      pre[a.company_id] = new Set((a.departments || []).map((o) => o.department_id));
    }
    setSelected(pre);
  }, [open, folder?._id, isPrompt]);

  // --- Fetch companies ---
  useEffect(() => {
    if (isPrompt || !open) return;
    const fetchCompanies = async () => {
      try {
        const res = await api.get(apiEndpoints.COMPANY);
        const valid = (res.data || []).filter(
          (c) => c?.company_id && c?.company_name
        );
        setCompanies(valid);
      } catch (err) {
        console.error("Failed to load companies:", err);
      } finally {
        setLoadingCompanies(false);
      }
    };
    fetchCompanies();
  }, [open, isPrompt]);

  // --- Company toggle ---
  const handleCompanyToggle = (company, checked) => {
    setSelected((prev) => {
      const copy = { ...prev };
      if (checked) {
        copy[company.company_id] = new Set();
      } else {
        delete copy[company.company_id];
      }
      return copy;
    });
  };

  // --- Department toggle ---
  const handleDepartmentToggle = (companyId, departmentId, checked) => {
    setSelected((prev) => {
      const copy = { ...prev };
      const set = new Set(copy[companyId] || []);
      if (checked) set.add(departmentId);
      else set.delete(departmentId);
      copy[companyId] = set;
      return copy;
    });
  };

  // --- Select All Companies toggle ---
  const allCompaniesSelected = useMemo(() => {
    if (companies.length === 0) return false;
    return companies.every((c) => {
      if (!selected[c.company_id]) return false;
      const deptIds = Object.keys(c.departments || {});
      if (deptIds.length === 0) return true;
      return deptIds.every((d) => selected[c.company_id]?.has(d));
    });
  }, [selected, companies]);

  const handleSelectAllCompanies = (checked) => {
    setSelected(() => {
      if (!checked) return {};
      const copy = {};
      for (const c of companies) {
        copy[c.company_id] = new Set(Object.keys(c.departments || {}));
      }
      return copy;
    });
  };

  // --- Select All Departments for a company ---
  const handleSelectAllDepartments = (companyId, departments, checked) => {
    setSelected((prev) => {
      const copy = { ...prev };
      if (checked) {
        copy[companyId] = new Set(Object.keys(departments || {}));
      } else {
        copy[companyId] = new Set();
      }
      return copy;
    });
  };

  // --- Validation ---
  const allValid = useMemo(() => {
    if (isPrompt) return true;
    const companiesSelected = Object.keys(selected);
    if (companiesSelected.length === 0) return true;
    for (const cid of companiesSelected) {
      if (!selected[cid] || selected[cid].size === 0) return false;
    }
    return true;
  }, [selected, isPrompt]);

  // --- Submit ---
  const handleSubmit = (e) => {
    e.preventDefault();

    if (!isPrompt && !allValid) {
      setShowValidationError(true);
      return;
    }

    setShowValidationError(false);
    const baseData = { ...folder };

    // Build attachments only if not prompt
    const attachments = Object.entries(selected).map(([companyId, departmentSet]) => {
      const company = companies.find((c) => c.company_id === companyId);

      const departments = Object.entries(company?.departments || {})
        .filter(([departmentId]) => departmentSet.has(departmentId))
        .map(([departmentId, departmentName]) => ({
          department_id: departmentId,
          department_name: departmentName,
        }));

      return {
        company_id: companyId,
        company_name: company?.company_name || "",
        departments,
      };
    });

    onSubmit({ ...baseData, attachments });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6">
          {/* Overlay */}
          <motion.div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            className={`relative w-full max-w-sm sm:max-w-xl md:max-w-3xl sm:max-h-[88vh] mx-auto rounded-xl border p-5 sm:p-6 shadow-lg flex flex-col ${modalBg}`}
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            {/* Close button */}
            <button
              className={`absolute top-3 right-3 ${closeBtn}`}
              onClick={onClose}
            >
              <X size={20} />
            </button>

            {/* Header */}
            <h3
              className={`text-lg sm:text-xl font-bold mb-3 ${darkMode ? "text-white" : "text-black"
                }`}
            >
              {createOrEdit === "Edit"
                ? `Edit ${area === "prompt"
                  ? "Folder"
                  : area === "level"
                    ? "Game"
                    : "Category"
                }`
                : `Create ${area === "prompt"
                  ? "Folder"
                  : area === "level"
                    ? "Game"
                    : "Category"
                }`}
            </h3>

            {/* Form */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              {/* Folder name */}
              <input
                type="text"
                required
                value={folder.name}
                onChange={(e) =>
                  setFolder((f) => ({ ...f, name: e.target.value }))
                }
                className={`px-3 py-2 rounded border text-sm sm:text-base focus:outline-none ${darkMode
                  ? "bg-[#181f2a55] text-white border-gray-700"
                  : "bg-cyan-50 text-black border-gray-300"
                  }`}
                placeholder="Folder name"
              />

              {/* Description */}
              <textarea
                value={folder.description}
                rows={7}
                onChange={(e) =>
                  setFolder((f) => ({ ...f, description: e.target.value }))
                }
                className={`px-3 py-2 w-full rounded border focus:outline-none resize-none flex-1 mt-2 custom-scroll text-sm sm:text-base ${darkMode
                  ? "bg-[#181f2a55] text-white border-gray-700"
                  : "bg-cyan-50 text-black border-gray-300"
                  }`}
                placeholder="Description (optional)"
              />

              {/* Assign (non-prompt only) */}
              {!isPrompt && (
                <div className="mt-4 flex flex-col min-h-0">
                  <label
                    className={`block text-sm font-medium mb-2 ${darkMode ? "text-gray-300" : "text-gray-700"
                      }`}
                  >
                    Assign to Companies / Departments
                  </label>

                  <div
                    className={`flex flex-col gap-3 max-h-[45vh] overflow-y-auto rounded-lg p-3 border ${darkMode
                      ? "border-gray-700 bg-[#1a1c1e]"
                      : "border-gray-200 bg-gray-50"
                      } custom-scroll`}
                  >
                    {loadingCompanies ? (
                      <p className="text-xs text-gray-400">
                        Loading companies...
                      </p>
                    ) : companies.length === 0 ? (
                      <p className="text-xs text-gray-400 italic">
                        No companies found.
                      </p>
                    ) : (
                      <>
                        {/* Select All Companies button */}
                        <div className={`flex items-center justify-end pb-1 mb-1 border-b ${darkMode ? "border-gray-700" : "border-gray-200"}`}>
                          <button
                            type="button"
                            onClick={() => handleSelectAllCompanies(!allCompaniesSelected)}
                            className={`text-[10px] font-semibold px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${allCompaniesSelected
                              ? darkMode
                                ? "border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                                : "border-red-300 bg-red-50 text-red-600 hover:bg-red-100"
                              : darkMode
                                ? "border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20"
                                : "border-blue-300 bg-blue-50 text-blue-600 hover:bg-blue-100"
                              }`}
                          >
                            {allCompaniesSelected ? "Deselect All" : "Select All"}
                          </button>
                        </div>

                        {companies.map((c) => {
                          const checked = !!selected[c.company_id];
                          const deptEntries = Object.entries(c.departments || {});
                          const allDeptsSelected = checked && deptEntries.length > 0 && deptEntries.every(([dId]) => selected[c.company_id]?.has(dId));
                          return (
                            <div key={c.company_id} className="p-2 rounded-md">
                              <div className="flex items-center justify-between gap-2">
                                <StatusCheckbox
                                  checked={checked}
                                  label={c.company_name}
                                  darkMode={darkMode}
                                  onChange={(e) =>
                                    handleCompanyToggle(c, e.target.checked)
                                  }
                                />
                                {checked && deptEntries.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleSelectAllDepartments(c.company_id, c.departments, !allDeptsSelected)}
                                    className={`text-[10px] font-semibold px-2 py-0.5 rounded border cursor-pointer transition-colors shrink-0 ${allDeptsSelected
                                      ? darkMode
                                        ? "border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                                        : "border-red-300 bg-red-50 text-red-600 hover:bg-red-100"
                                      : darkMode
                                        ? "border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20"
                                        : "border-blue-300 bg-blue-50 text-blue-600 hover:bg-blue-100"
                                      }`}
                                  >
                                    {allDeptsSelected ? "Deselect all departments" : "Select all departments"}
                                  </button>
                                )}
                              </div>
                              {checked && (
                                <div className="pl-6 mt-2 flex flex-col gap-1">
                                  {!c.departments || deptEntries.length === 0 ? (
                                    <p className="text-xs text-gray-400 italic">No departments found.</p>
                                  ) : (
                                    deptEntries.map(([departmentId, departmentName]) => (
                                      <StatusCheckbox
                                        key={departmentId}
                                        checked={selected[c.company_id]?.has(departmentId)}
                                        label={departmentName}
                                        darkMode={darkMode}
                                        onChange={(e) =>
                                          handleDepartmentToggle(c.company_id, departmentId, e.target.checked)
                                        }
                                      />
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Validation error */}
              {!isPrompt && showValidationError && !allValid && (
                <div className="flex items-center gap-2 text-red-500 text-sm mt-3">
                  <AlertTriangle size={16} />
                  <span>
                    Please select at least one department for each chosen company.
                  </span>
                </div>
              )}

              {/* General error */}
              {error && <div className="text-red-500 text-sm mt-2">{error}</div>}

              {/* Buttons */}
              <div className="mt-auto pt-4 flex flex-wrap justify-center sm:justify-end gap-3">
                <Button loading={loading}>Save</Button>
                <CancelButton onClick={onClose} />
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
