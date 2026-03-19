import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../../../../../services/api.js";
import { apiEndpoints } from "../../../../../../apiEndpoints.js";
import { useDarkMode } from "../../../../../../context/DarkModeContext.jsx";
import AppNotification from "../../../../../ui/AppNotification.jsx";
import { ArrowLeft, ArrowRight, RotateCcw, X } from "lucide-react";
import Loader from "../../../../../ui/Loader.jsx";
import PerformanceSummary from "./mcq-results/PerformanceSummary.jsx";
import CategorySummary from "./mcq-results/CategorySummary.jsx";
import QuestionSidebar from "./mcq-results/Sidebar.jsx";
import QuestionsSection from "./mcq-results/QuestionsSection.jsx";
import McqDiagnosticView from "../../McqDiagnosticView.jsx";

const MCQResults = ({ userObj, overrideBatchId, modalMode = false, onClose }) => {
  const { darkMode } = useDarkMode();
  const { batchId: routeBatchId } = useParams();
  const batchId = overrideBatchId || routeBatchId;
  const navigate = useNavigate();

  const [notification, setNotification] = useState(null);
  const [overallScore, setOverallScore] = useState(0);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [hasMultipleCategories, setHasMultipleCategories] = useState(false);


  useEffect(() => {
    if ((!userObj?.id && !userObj?._id) || !batchId) return;

    const fetchCategories = async () => {
      try {
        setLoadingCategories(true);
        const res = await api.get(apiEndpoints.GET_BATCH_CATEGORIES(batchId), {
          params: { userId: userObj?.id || userObj?._id },
        });
        const score = res.data?.overallScore || 0;
        const list = (res.data?.categories || []).sort((a, b) => a.name.localeCompare(b.name));
        const multipleCategories = list.length > 1;
        setHasMultipleCategories(multipleCategories);
        setOverallScore(score);
        setCategories(list);
        if (list.length > 0) setActiveCategory(list[0]._id);
      } catch (err) {
        console.error("Error fetching categories:", err);
        setNotification({
          message: "Failed to load categories.",
          type: "error",
        });
      } finally {
        setLoadingCategories(false);
      }
    };

    fetchCategories();
  }, [batchId, userObj]);

  useEffect(() => {
    if (!activeCategory || (!userObj?.id && !userObj?._id) || !batchId) return;

    const fetchResults = async () => {
      try {
        setLoading(true);
        const res = await api.get(
          apiEndpoints.GET_BATCH_MCQ_RESPONSES(batchId),
          { params: { userId: userObj?.id || userObj?._id, categoryId: activeCategory } }
        );
        const resultsData = res.data?.results || [];
        setResults({ ...res.data, results: resultsData });
      } catch (err) {
        console.error("Error fetching category results:", err);
        setNotification({
          message: "Failed to load questions.",
          type: "error",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [activeCategory, batchId, userObj]);

  const handleRetake = () => {
    navigate("/mcq");
  };

  // only show “no results” after loading is fully complete
  if (!loadingCategories && categories.length === 0) {
    return (
      <div
        className={`flex flex-col items-center justify-center h-[80vh] text-center ${darkMode ? "text-gray-300" : "text-gray-700"
          }`}
      >
        <h2 className="text-xl font-semibold mb-2">
          No results found for this attempt.
        </h2>
        {!modalMode && (
          <button
            onClick={() => navigate("/mcq")}
            className="mt-4 flex items-center gap-2 px-5 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 transition"
          >
            <ArrowLeft size={18} />
            <span>Back to MCQs</span>
          </button>
        )}
      </div>
    );
  }

  if (loadingCategories || !results) {
    return (
      <div className={`flex items-center justify-center ${modalMode ? "h-full" : "min-h-[calc(100vh-4rem)]"} ${darkMode ? "bg-[#0f0f1a]" : "bg-gray-50"}`}>
        <Loader />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col sm:flex-row ${modalMode ? "h-full overflow-hidden" : "min-h-[calc(100vh-4rem)]"
        } ${darkMode ? "bg-[#0f0f1a] text-gray-100" : "bg-gray-50 text-gray-800"}`}
    >
      {notification && (
        <AppNotification
          message={notification.message}
          type={notification.type}
          duration={2500}
          onClose={() => setNotification(null)}
        />
      )}

      <QuestionSidebar
        modalMode={modalMode}
        questions={results?.results || []}
        loading={loading}
        categories={categories.map((c) => ({
          id: c._id,
          name: c.name,
          total: c.total,
          attempted: c.attempted,
          correct: c.correct,
          score: c.score,
        }))}
        darkMode={darkMode}
        activeCategory={activeCategory}
        onSelectCategory={(id) => {
          if (id && id !== activeCategory) setActiveCategory(id);
        }}
        onRetake={handleRetake}
        onNextSection={() => navigate("/subjective-questions")}
      />

      <div className="flex-1 overflow-y-auto custom-scroll px-2 py-4">
        {modalMode && (
          <div className="flex justify-end mb-4">
            <button
              onClick={onClose}
              className={`rounded-full transition cursor-pointer ${darkMode
                ? "text-gray-400 hover:text-gray-200"
                : "text-gray-500 hover:text-gray-700"
                }`}
            >
              <X size={22} />
            </button>
          </div>
        )}
        <div className="max-w-6xl mx-auto flex flex-col gap-8 min-h-[50vh]">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader />
            </div>
          ) : (
            <>
              {!modalMode && (
                <div className="mb-2">
                </div>
              )}
              <PerformanceSummary
                results={results}
                hasMultipleCategories={hasMultipleCategories}
                overallScore={overallScore}
                darkMode={darkMode}
              />
              <CategorySummary
                categories={categories.map((c) => ({
                  id: c._id,
                  name: c.name,
                  total: c.total,
                  attempted: c.attempted,
                  correct: c.correct,
                  score: c.score,
                }))}
                darkMode={darkMode}
                activeCategory={activeCategory}
                onSelect={(id) => {
                  if (id && id !== activeCategory) setActiveCategory(id);
                }}
              />

              {results?.results?.length > 0 && (
                <McqDiagnosticView
                  mcqResponses={results.results}
                  darkMode={darkMode}
                />
              )}

              <QuestionsSection
                questions={results?.results || []}
                darkMode={darkMode}
                activeCategory={activeCategory}
              />
            </>
          )}
        </div>
      </div>

    </div>
  );
};

export default MCQResults;
