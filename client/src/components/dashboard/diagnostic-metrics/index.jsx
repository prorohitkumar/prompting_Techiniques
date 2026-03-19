import { useEffect, useRef, useState } from "react";
import api from "../../../services/api";
import { apiEndpoints } from "../../../apiEndpoints";
import { motion, AnimatePresence } from "framer-motion";
import AppNotification from "../../ui/AppNotification";
import ActionButtons from "../../ui/ActionButtons";
import ConfirmModal from "../../ui/ConfirmModal";
import Button from "../../ui/Button";
import Loader from "../../ui/Loader";
import DimensionsDetailModal from "./DimensionsDetailModal";
import { AlertTriangle, ChevronDown, ChevronRight, LayoutGrid, Plus } from "lucide-react";

// Hook: detect if text is truncated
function useIsTruncated(text) {
  const ref = useRef(null);
  const [truncated, setTruncated] = useState(false);

  useEffect(() => {
    const checkTruncation = () => {
      if (ref.current) {
        setTruncated(ref.current.scrollHeight > ref.current.clientHeight);
      }
    };
    checkTruncation();
    window.addEventListener("resize", checkTruncation);
    return () => window.removeEventListener("resize", checkTruncation);
  }, [text]);

  return [ref, truncated];
}

// Component: Single Metric Card (Sub-dimension)
function MetricCard({ metric, darkMode, handleEdit, confirmDelete, openDetail }) {
  const [descRef, isTruncated] = useIsTruncated(metric.description);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`group relative p-5 rounded-xl transition-all duration-300 border flex flex-col shadow-md h-full ${darkMode
        ? "bg-[#1c1c1e] border-gray-700 hover:shadow-lg hover:shadow-indigo-500/5"
        : "bg-white border-gray-200 hover:border-indigo-400/40 hover:shadow-md"
        }`}
    >
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-sm font-semibold tracking-tight line-clamp-2 pr-12">{metric.name}</h3>
        <div className="absolute top-4 right-4 flex gap-1">
          <ActionButtons
            onEdit={() => handleEdit(metric)}
            onDelete={() => confirmDelete(metric._id)}
            darkMode={darkMode}
            mini
          />
        </div>
      </div>

      <p
        ref={descRef}
        className={`text-xs leading-relaxed line-clamp-3 mb-1 flex-1 ${darkMode ? "text-gray-400" : "text-gray-600"
          }`}
      >
        {metric.description}
      </p>

      {isTruncated && (
        <div className="mt-2 text-right">
          <button
            onClick={() => openDetail(metric)}
            className="cursor-pointer text-[10px] font-medium text-indigo-500 hover:text-indigo-400 uppercase tracking-wider"
          >
            Details
          </button>
        </div>
      )}
    </motion.div>
  );
}

// Component: Grouping by Dimension
function DimensionGroup({ dimension, metrics, darkMode, handleEdit, confirmDelete, openDetail }) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className={`rounded-xl overflow-hidden border transition-all duration-300 ${darkMode
      ? "bg-[#141416] border-white/5 shadow-inner shadow-white/[0.02]"
      : "bg-white border-gray-200 shadow-sm"
      }`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between p-5 transition-colors group ${darkMode ? "hover:bg-white/[0.03]" : "hover:bg-gray-50"
          }`}
      >
        <div className="flex items-center gap-4">
          <div className={`p-2.5 rounded-xl transition-colors ${darkMode
            ? "bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500/20"
            : "bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100"
            }`}>
            <LayoutGrid size={20} />
          </div>
          <div className="text-left">
            <h3 className="font-bold text-sm tracking-wider uppercase">{dimension}</h3>
            <p className={`text-[11px] font-medium ${darkMode ? "text-gray-500" : "text-gray-400"}`}>
              Contains {metrics.length} {metrics.length === 1 ? 'Sub-dimension' : 'Sub-dimensions'}
            </p>
          </div>
        </div>
        <div className={`p-1.5 rounded-full transition-all ${darkMode ? "bg-white/5 group-hover:bg-white/10" : "bg-gray-100 group-hover:bg-gray-200"
          }`}>
          {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className={`p-5 grid gap-5 grid-cols-1 md:grid-cols-2 xl:grid-cols-3 auto-rows-fr border-t ${darkMode ? "border-white/5 bg-black/10" : "border-gray-100 bg-gray-50/30"
              }`}>
              {metrics.map((m) => (
                <MetricCard
                  key={m._id}
                  metric={m}
                  darkMode={darkMode}
                  handleEdit={handleEdit}
                  confirmDelete={confirmDelete}
                  openDetail={openDetail}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DiagnosticMetrics({ darkMode, themeColors }) {
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    dimensions: "",
  });
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState(null);
  const [errors, setErrors] = useState({});

  const formPanelRef = useRef(null);
  const [isMobileView, setIsMobileView] = useState(false);

  useEffect(() => {
    const checkScreen = () => setIsMobileView(window.innerWidth < 1024);
    checkScreen();
    window.addEventListener("resize", checkScreen);
    return () => window.removeEventListener("resize", checkScreen);
  }, []);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await api.get(apiEndpoints.GET_DIAGNOSTIC_METRICS);
      setMetrics(res.data || []);
    } catch {
      setNotification({
        message: "Failed to load diagnostic metrics",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  // Group metrics by dimension
  const groupedMetrics = metrics.reduce((acc, current) => {
    const dim = current.dimensions || "Unassigned";
    if (!acc[dim]) acc[dim] = [];
    acc[dim].push(current);
    return acc;
  }, {});

  const uniqueDimensions = [...new Set(metrics.map(m => m.dimensions))].filter(Boolean);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));

    if (name === "name") {
      const duplicate = metrics.some(
        (m) =>
          m.name.trim().toLowerCase() === value.trim().toLowerCase() &&
          m._id !== editingId
      );
      if (duplicate) {
        setErrors((prev) => ({
          ...prev,
          name: "A sub-dimension with this name already exists.",
        }));
      }
    }
  };

  const handleSave = async () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "Sub-dimension name is required.";
    if (!form.description.trim()) newErrors.description = "Description is required.";
    if (!form.dimensions.trim()) newErrors.dimensions = "Dimension name is required.";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await api.put(apiEndpoints.DIAGNOSTIC_METRIC(editingId), form);
        setNotification({ message: "Sub-dimension updated", type: "success" });
      } else {
        await api.post(apiEndpoints.ADD_DIAGNOSTIC_METRIC, form);
        setNotification({ message: "Sub-dimension added", type: "success" });
      }
      setForm({ name: "", description: "", dimensions: "" });
      setEditingId(null);
      fetchMetrics();
    } catch (error) {
      console.error("Failed to save metric:", error);
      setNotification({ message: "Failed to save sub-dimension", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (metric) => {
    setEditingId(metric._id);
    setForm({
      name: metric.name,
      description: metric.description,
      dimensions: metric.dimensions,
    });
    setErrors({});
    if (isMobileView && formPanelRef.current) {
      formPanelRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const confirmDelete = (id) => {
    setSelectedId(id);
    setConfirmOpen(true);
  };

  const handleDelete = async () => {
    try {
      await api.delete(apiEndpoints.DIAGNOSTIC_METRIC(selectedId));
      setNotification({ message: "Sub-dimension deleted", type: "success" });
      fetchMetrics();
    } catch {
      setNotification({ message: "Failed to delete sub-dimension", type: "error" });
    } finally {
      setConfirmOpen(false);
      setSelectedId(null);
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm({ name: "", description: "", dimensions: "" });
  };

  const openDetail = (metric) => {
    setSelectedMetric(metric);
    setDetailOpen(true);
  };

  return (
    <div
      className={`flex flex-col lg:flex-row rounded-md max-sm:p-1 sm:p-2 ${themeColors.tableBg[darkMode ? "dark" : "light"]}`}
    >
      {notification && (
        <AppNotification {...notification} duration={1800} onClose={() => setNotification(null)} />
      )}

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        title="Delete Sub-dimension"
        message="Are you sure you want to delete this sub-dimension?"
        confirmText="Delete"
        darkMode={darkMode}
      />

      <DimensionsDetailModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        metric={selectedMetric}
        darkMode={darkMode}
      />

      {/* LEFT FORM PANEL - Stickiness fixed by exact parity with EvaluationMetrics */}
      <div
        ref={isMobileView ? formPanelRef : null}
        className={`w-full min-lg:w-sm shrink-0 lg:sticky lg:top-20 lg:self-start rounded-md border px-5 py-6 sm:px-6 sm:py-8 lg:mx-3
        ${darkMode ? "bg-[#121214] border-neutral-700" : "bg-white border-neutral-200"}`}
      >
        <h1 className="text-xl sm:text-2xl font-semibold mb-6">
          Diagnostic Metrics
        </h1>

        <motion.div layout="position">
          <h2 className={`text-sm font-semibold mb-2 ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
            {editingId ? "Modify Existing" : "Create New Sub-dimension"}
          </h2>

          <div className="flex flex-col gap-5">
            {/* Sub-dimension Name */}
            <div>
              <label className={`text-sm mb-1 block ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                Sub-dimension Name
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g., Code Quality, Prompt Clarity"
                className={`w-full rounded-lg px-4 py-2 text-sm border focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all ${darkMode ? "bg-[#1b1b1d] border-white/10 text-gray-100 placeholder-gray-600" : "bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400"
                  }`}
              />
              {errors.name && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertTriangle size={14} />
                  {errors.name}
                </p>
              )}
            </div>

            {/* Dimension Selection */}
            <div className={`p-4 rounded-xl border transition-all ${darkMode ? "bg-indigo-500/5 border-indigo-500/20" : "bg-indigo-50/30 border-indigo-100"}`}>
              <div className="flex justify-between items-center mb-1.5">
                <label className={`text-xs font-bold uppercase tracking-wider ${darkMode ? "text-indigo-400" : "text-indigo-600"}`}>
                  Main Dimension
                </label>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${darkMode ? "bg-indigo-500/20 text-indigo-300" : "bg-indigo-100 text-indigo-700"}`}>
                  Dropdown + Type
                </span>
              </div>

              <div className="relative group">
                <input
                  name="dimensions"
                  list="dimensions-list"
                  value={form.dimensions}
                  onChange={handleChange}
                  placeholder="Select existing or type new..."
                  className={`w-full rounded-lg pl-4 pr-10 py-2.5 text-sm border focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all ${darkMode
                    ? "bg-[#1b1b1d] border-white/10 text-gray-100 placeholder-gray-600 group-hover:border-indigo-500/40"
                    : "bg-white border-gray-300 text-gray-900 placeholder-gray-400 group-hover:border-indigo-400"
                    }`}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                  <ChevronDown size={16} />
                </div>
                <datalist id="dimensions-list">
                  {uniqueDimensions.map(d => <option key={d} value={d} />)}
                </datalist>
              </div>

              <p className={`text-[10px] mt-2 leading-tight ${darkMode ? "text-gray-500" : "text-gray-400"}`}>
                Type a new name to create a new dimension, or pick from the list.
              </p>

              {errors.dimensions && (
                <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
                  <AlertTriangle size={14} />
                  {errors.dimensions}
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className={`text-sm mb-1 block ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={isMobileView ? 8 : 5}
                placeholder="What exactly does this sub-dimension measure?"
                className={`w-full rounded-lg px-4 py-2 text-sm border resize-y focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all ${darkMode ? "bg-[#1b1b1d] border-white/10 text-gray-100 placeholder-gray-600" : "bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400"
                  }`}
              />
              {errors.description && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertTriangle size={14} />
                  {errors.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-8">
            <Button
              loading={saving}
              onClick={handleSave}
            >
              {editingId ? "Update" : "+ Add Sub-dimension"}
            </Button>
            {editingId && (
              <Button
                variant="secondary"
                onClick={handleCancel}
              >
                Cancel
              </Button>
            )}
          </div>
        </motion.div>
      </div>

      {/* RIGHT CONTENT - Grouped Dimensions */}
      <div className="flex-1 lg:py-0 py-8">
        {loading ? (
          <div className="p-10 h-full flex items-center justify-center">
            <Loader />
          </div>
        ) : metrics.length === 0 ? (
          <div className={`p-10 text-center rounded-xl border-2 border-dashed ${darkMode ? "border-white/5 text-gray-600" : "border-gray-200 text-gray-400"
            }`}>
            <p className="text-sm italic">No dimensions created yet. Use the panel on the left to get started.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.keys(groupedMetrics).sort().map((dim) => (
              <DimensionGroup
                key={dim}
                dimension={dim}
                metrics={groupedMetrics[dim]}
                darkMode={darkMode}
                handleEdit={handleEdit}
                confirmDelete={confirmDelete}
                openDetail={openDetail}
              />
            ))}
          </div>
        )}
      </div>
    </div >
  );
}

export default DiagnosticMetrics;
