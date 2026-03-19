import { useEffect, useRef, useState } from "react";
import api from "../../../services/api";
import { apiEndpoints } from "../../../apiEndpoints";
import { motion } from "framer-motion";
import AppNotification from "../../ui/AppNotification";
import ActionButtons from "../../ui/ActionButtons";
import ConfirmModal from "../../ui/ConfirmModal";
import Button from "../../ui/Button";
import Loader from "../../ui/Loader";
import MetricDetailModal from "./MetricDetailModal";
import { AlertTriangle } from "lucide-react";

//  Hook: detect if text is truncated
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

//  Component: Single Metric Card
function MetricCard({ metric, darkMode, handleEdit, confirmDelete, openDetail }) {
  const [descRef, isTruncated] = useIsTruncated(metric.description);

  return (
    <motion.div
      layout="position"
      key={metric._id}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className={`group relative p-5 rounded-xl shadow-sm border flex flex-col h-full ${darkMode
        ? "bg-[#18181a] border-white/10 hover:border-indigo-500/40"
        : "bg-white border-gray-200 hover:border-indigo-400/40"
        }`}
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-lg font-semibold line-clamp-2 pr-10">{metric.name}</h3>
        <ActionButtons
          onEdit={() => handleEdit(metric)}
          onDelete={() => confirmDelete(metric._id)}
          darkMode={darkMode}
        />
      </div>

      <p
        className={`text-xs mb-1 font-medium ${metric.category === "required" ? "text-emerald-500" : "text-indigo-400"
          }`}
      >
        {metric.category === "required" ? "Required Metric" : "Optional Metric"}
      </p>

      <p
        ref={descRef}
        className={`text-sm leading-relaxed line-clamp-3 flex-1 ${darkMode ? "text-gray-300" : "text-gray-700"
          }`}
      >
        {metric.description}
      </p>

      {isTruncated && (
        <div className="mt-2 text-right">
          <button
            onClick={() => openDetail(metric)}
            className="cursor-pointer text-xs font-medium text-indigo-500 hover:text-indigo-400"
          >
            Read more →
          </button>
        </div>
      )}
    </motion.div>
  );
}

function EvaluationMetrics({ darkMode, themeColors }) {
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "optional",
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
    const checkScreen = () => setIsMobileView(window.innerWidth < 1024); // lg breakpoint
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
      const res = await api.get(apiEndpoints.GET_EVALUATION_METRICS);
      setMetrics(res.data || []);
    } catch {
      setNotification({
        message: "Failed to load evaluation metrics",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    // update form value
    setForm((prev) => ({ ...prev, [name]: value }));

    // clear existing error when typing
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));

    // Live duplicate check for name
    if (name === "name") {
      const duplicate = metrics.some(
        (m) =>
          m.name.trim().toLowerCase() === value.trim().toLowerCase() &&
          m._id !== editingId // allow editing the same metric
      );

      if (duplicate) {
        setErrors((prev) => ({
          ...prev,
          name: "A metric with this name already exists.",
        }));
      }
    }
  };


  const handleSave = async () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "Metric name is required.";
    if (!form.description.trim()) newErrors.description = "Description is required.";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      if (editingId) {
        await api.put(apiEndpoints.EVALUATION_METRIC(editingId), form);
        setNotification({ message: "Metric updated", type: "success" });
      } else {
        await api.post(apiEndpoints.ADD_EVALUATION_METRIC, form);
        setNotification({ message: "Metric added", type: "success" });
      }

      setForm({ name: "", description: "", category: "optional" });
      setEditingId(null);
      fetchMetrics();
    } catch (error) {
      console.error("Failed to save metric:", error);
      if (error.response?.status === 409) {
        setErrors({ name: "A metric with this name already exists." });
      } else {
        setNotification({
          message: "Failed to save metric",
          type: "error",
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (metric) => {
    setEditingId(metric._id);
    setForm({
      name: metric.name,
      description: metric.description,
      category: metric.category || "optional",
    });

    setErrors({});

    // Scroll smoothly to the form panel on mobile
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
      await api.delete(apiEndpoints.EVALUATION_METRIC(selectedId));
      setNotification({ message: "Metric deleted", type: "success" });
      fetchMetrics();
    } catch {
      setNotification({ message: "Failed to delete metric", type: "error" });
    } finally {
      setConfirmOpen(false);
      setSelectedId(null);
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm({ name: "", description: "", category: "optional" });
  };

  const openDetail = (metric) => {
    setSelectedMetric(metric);
    setDetailOpen(true);
  };

  return (
    <div
      className={`flex flex-col lg:flex-row rounded-md max-sm:p-1 sm:p-2 ${themeColors.tableBg[darkMode ? "dark" : "light"]}`}
    >
      {/* AppNotification */}
      {notification && (
        <AppNotification
          message={notification.message}
          type={notification.type}
          duration={1800}
          onClose={() => setNotification(null)}
        />
      )}

      {/* Confirm & Detail Modals */}
      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        title="Delete Metric"
        message="Are you sure you want to delete this metric?"
        confirmText="Delete"
        darkMode={darkMode}
      />

      <MetricDetailModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        metric={selectedMetric}
        darkMode={darkMode}
      />

      {/* LEFT FORM PANEL */}
      <div
        ref={isMobileView ? formPanelRef : null}
        className={`w-full min-lg:w-sm max-md:w-full shrink-0 lg:sticky lg:top-20 lg:self-start rounded-md border px-5 py-6 sm:px-6 sm:py-8 lg:mx-3
        ${darkMode ? "bg-[#121214] border-neutral-700" : "bg-white border-neutral-200"}`}
      >
        <h1 className="text-xl sm:text-2xl font-semibold mb-6">
          Evaluation Metrics
        </h1>

        <motion.div layout="position">
          <h2 className="text-lg font-medium mb-4">
            {editingId ? "Edit Metric" : "Add New Metric"}
          </h2>

          <div className="flex flex-col gap-5">
            {/* Metric Name */}
            <div>
              <label className={`text-sm mb-1 block ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                Metric Name
              </label>
              <input
                name="name"
                value={form.name}
                onChange={(e) => {
                  handleChange(e);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                }}
                placeholder="e.g., Clarity, Completeness"
                className={`w-full rounded-lg px-4 py-2 text-sm border focus:ring-2 focus:ring-indigo-500 focus:outline-none ${darkMode
                  ? "bg-[#1b1b1d] border-white/10 text-gray-100"
                  : "bg-gray-50 border-gray-300 text-gray-900"
                  }`}
              />
              {errors.name && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertTriangle size={14} />
                  {errors.name}
                </p>
              )}
            </div>

            {/* Category */}
            <div>
              <label
                className={`text-sm block ${darkMode ? "text-gray-300" : "text-gray-600"
                  }`}
              >
                Category
              </label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className={`w-full rounded-lg px-4 py-2 text-sm border focus:ring-2 focus:ring-indigo-500 focus:outline-none ${darkMode
                  ? "bg-[#1b1b1d] border-white/10 text-gray-100"
                  : "bg-gray-50 border-gray-300 text-gray-900"
                  }`}
              >
                <option className={darkMode ? "bg-[#1b1b1d] text-gray-100" : "bg-white text-gray-900"} value="required">Required</option>
                <option className={darkMode ? "bg-[#1b1b1d] text-gray-100" : "bg-white text-gray-900"} value="optional">Optional</option>
              </select>
            </div>

            {/* Description */}
            <div>
              <label
                className={`text-sm mb-1 block ${darkMode ? "text-gray-300" : "text-gray-600"
                  }`}
              >
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={(e) => {
                  handleChange(e);
                  if (errors.description) setErrors((prev) => ({ ...prev, description: "" }));
                }}
                rows={isMobileView ? 10 : 5}
                placeholder="Describe what this metric measures..."
                className={`w-full rounded-lg px-4 py-2 text-sm border resize-y focus:ring-2 focus:ring-indigo-500 focus:outline-none ${darkMode
                  ? "bg-[#1b1b1d] border-white/10 text-gray-100"
                  : "bg-gray-50 border-gray-300 text-gray-900"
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

          <div className="flex justify-end gap-3 mt-8 flex-wrap">
            <Button
              loading={saving}
              onClick={handleSave}
            >
              {editingId ? "Update" : "+ Add New Metric"}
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

      {/* RIGHT METRICS DISPLAY */}
      <div
        className={`flex-1 py-8`}
      >
        {loading ? (
          <div className="p-10 h-full flex items-center justify-center">
            <Loader />
          </div>
        ) : metrics.length === 0 ? (
          <div className={`p-10 text-center rounded-xl border-2 border-dashed ${darkMode ? "border-white/5 text-gray-600" : "border-gray-200 text-gray-400"
            }`}>
            <p className="text-sm italic">No evaluation metrics created yet.</p>
          </div>
        ) : (
          <motion.div
            layout="position"
            className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3 auto-rows-fr"
          >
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
          </motion.div>
        )}
      </div>
    </div>
  );

}

export default EvaluationMetrics;
