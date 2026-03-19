import { useEffect, useState } from "react";
import { X } from "lucide-react";
import Loader from "../../../../ui/Loader";
import api from "../../../../../services/api";
import { apiEndpoints } from "../../../../../apiEndpoints";
import MetaInfo from "./MetaInfo";
import SubjectiveSection from "./SubjectiveSection";
import LevelSection from "./LevelSection";

export default function AttemptDetailsModal({
  open,
  onClose,
  details,
  loading,
  darkMode,
}) {
  const [metrics, setMetrics] = useState([]);
  const [metricsLoading, setMetricsLoading] = useState(true);

  useEffect(() => {
    if (!open) return;

    const fetchMetrics = async () => {
      try {
        const res = await api.get(apiEndpoints.GET_EVALUATION_METRICS);
        setMetrics(res.data || []);
      } catch (err) {
        console.error("Failed to load metrics:", err);
      } finally {
        setMetricsLoading(false);
      }
    };

    fetchMetrics();
  }, [open]);

  if (!open) return null;

  const data = details?.assessment ? details : details?.attempt || details;
  const isMCQ =
    data &&
    (data.correct === true ||
      data.correct === false ||
      data.isCorrect === true ||
      data.isCorrect === false);

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="absolute inset-0 pointer-events-auto" onClick={onClose} />

      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative flex flex-col md:w-[92vw] max-md:w-full max-w-5xl md:h-[90vh] max-md:h-full rounded-xl shadow-2xl overflow-hidden border ${darkMode
          ? "bg-[#1e2329] border-gray-700 text-gray-100"
          : "bg-white border-gray-200 text-gray-900"
          }`}
      >
        {/* Header */}
        <div
          className={`sticky top-0 z-10 flex justify-between items-center px-6 py-4 border-b ${darkMode
            ? "bg-[#1e2329]/90 border-gray-700 backdrop-blur-sm"
            : "bg-white/90 border-gray-200 backdrop-blur-sm"
            }`}
        >
          <h2 className="text-lg font-semibold tracking-wide">
            Attempt Details
          </h2>
          <button
            onClick={onClose}
            className={`cursor-pointer ${darkMode
              ? "text-gray-400 hover:text-gray-200"
              : "text-gray-500 hover:text-gray-700"
              }`}
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-6">
          {loading || metricsLoading ? (
            <div className="flex justify-center items-center h-full">
              <Loader />
            </div>
          ) : details?.error ? (
            <p className="text-red-500 text-center text-sm mt-4">
              {details.error}
            </p>
          ) : (
            <div className="space-y-6 animate-fadeIn">
              <MetaInfo data={data} darkMode={darkMode} isMCQ={isMCQ} />

              {isMCQ ? (
                null
              ) : data.level ? (
                <LevelSection
                  data={data}
                  darkMode={darkMode}
                  metrics={metrics}
                />
              ) : (
                <SubjectiveSection
                  data={data}
                  darkMode={darkMode}
                  metrics={metrics}
                />
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
