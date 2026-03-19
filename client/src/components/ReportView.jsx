import { useState, useEffect, useRef } from "react";
import { FileText, Download, Loader as LoaderIcon, AlertCircle } from "lucide-react";
import { useDarkMode } from "../context/DarkModeContext";
import { themeColors } from "../constant/themeColors";
import api from "../services/api";
import { apiEndpoints } from "../apiEndpoints";
import UserRadarChart from "./dashboard/user-management/UserDetailsModal/UserRadarChart";

function ReportView({ user, onClose, isAdmin = false }) {
  const { darkMode } = useDarkMode();
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        setLoading(true);
        const response = await api.post(apiEndpoints.GENERATE_REPORT, {
          userId: user._id || user.id,
          latest: true,
        });

        // Enhance response data with detailed stats including attempt records
        const enhancedData = {
          ...response.data,
          stats: {
            mcqData: response.data.mcqResponses || [],
            subjectiveData: response.data.subjectiveResponses || [],
            gameData: response.data.levelResponses || [],
          }
        };

        setReportData(enhancedData);
      } catch (err) {
        console.error("Error fetching report:", err);
        setError("Failed to generate report. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [user]);



  const generateReportText = () => {
    if (!reportData) return "";
    const { user: userData, report, stats } = reportData;
    let text = `PERFORMANCE REPORT\n`;
    text += `${"=".repeat(80)}\n\n`;
    text += `User: ${userData.username}\nEmail: ${userData.email}\nGenerated: ${new Date().toLocaleString()}\n\n`;

    // If report is structured JSON
    if (report && typeof report === 'object') {
      if (report.mcq) {
        text += `MCQ ASSESSMENT\n${"─".repeat(80)}\n`;
        text += `Performance Summary: ${report.mcq.performanceSummary}\n`;
        text += `Strengths: ${report.mcq.strengths?.join(", ")}\n`;
        text += `Challenges: ${report.mcq.challenges?.join(", ")}\n`;
        text += `Improvement Areas: ${report.mcq.improvementAreas?.join(", ")}\n`;
        text += `Key Insights: ${report.mcq.keyInsights}\n\n`;
      }
      if (report.subjective) {
        text += `SUBJECTIVE ASSESSMENT\n${"─".repeat(80)}\n`;
        text += `Performance Summary: ${report.subjective.performanceSummary}\n`;
        text += `Strengths: ${report.subjective.strengths?.join(", ")}\n`;
        text += `Quality Assessment: ${report.subjective.qualityAssessment}\n`;
        text += `Improvement Areas: ${report.subjective.improvementAreas?.join(", ")}\n`;
        text += `Learning Progress: ${report.subjective.learningProgress}\n\n`;
      }
      if (report.game) {
        text += `GAME ASSESSMENT\n${"─".repeat(80)}\n`;
        text += `Performance Summary: ${report.game.performanceSummary}\n`;
        text += `Strengths: ${report.game.strengths?.join(", ")}\n`;
        text += `Challenges: ${report.game.challenges?.join(", ")}\n`;
        text += `Skill Development: ${report.game.skillDevelopment}\n`;
        text += `Recommendations: ${report.game.recommendations?.join(", ")}\n\n`;
      }
      if (report.overallAnalysis) {
        text += `OVERALL ANALYSIS\n${"─".repeat(80)}\n`;
        text += `Summary: ${report.overallAnalysis.summary}\n`;
        text += `Strengths: ${report.overallAnalysis.strengths?.join(", ")}\n`;
        text += `Development Areas: ${report.overallAnalysis.developmentAreas?.join(", ")}\n`;
        text += `Next Steps: ${report.overallAnalysis.nextSteps?.join(", ")}\n\n`;
      }
    } else {
      // Fallback for raw text
      text += report?.rawText || "No report available\n";
    }

    return text;
  };

  if (loading) {
    return (
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center ${darkMode ? "bg-black/60" : "bg-black/30"
          } backdrop-blur-sm`}
        onClick={onClose}
      >
        <div
          className={`${darkMode ? "bg-gray-900" : "bg-gray-300"} rounded-lg p-8 flex flex-col items-center gap-4`}
          onClick={(e) => e.stopPropagation()}
        >
          <LoaderIcon className="w-8 h-8 animate-spin text-purple-500" />
          <p className={darkMode ? "text-gray-300" : "text-gray-700"}>
            Generating report...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center ${darkMode ? "bg-black/60" : "bg-black/30"
          } backdrop-blur-sm`}
        onClick={onClose}
      >
        <div
          className={`${themeColors.modal[darkMode ? "dark" : "light"]} rounded-lg p-8 max-w-lg w-[90%]`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle className="w-6 h-6 text-red-500" />
            <h3
              className={`text-lg font-bold ${darkMode ? "text-red-400" : "text-red-600"
                }`}
            >
              Error
            </h3>
          </div>
          <p className={darkMode ? "text-gray-300" : "text-gray-700"}>
            {error}
          </p>
        </div>
      </div>
    );
  }

  if (!reportData) {
    return null;
  }

  const { user: userData, report, stats } = reportData;

  // Helper function to render section content
  const renderSection = (title, data, icon, colorClass) => {
    if (!data) return null;

    return (
      <div className={reportSectionClass}>
        <div className="flex items-center gap-3 mb-4">
          {icon}
          <h3 className={`text-xl font-bold ${colorClass}`}>
            {title}
          </h3>
        </div>
        <div className={`space-y-3 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
          {data.performanceSummary && (
            <div>
              <p className="font-semibold mb-1">Performance Summary</p>
              <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                {data.performanceSummary}
              </p>
            </div>
          )}

          {data.strengths && data.strengths.length > 0 && (
            <div>
              <p className="font-semibold text-green-500 mb-1">Strengths</p>
              <ul className="list-disc list-inside space-y-1">
                {data.strengths.map((strength, idx) => (
                  <li key={idx} className="text-sm">{strength}</li>
                ))}
              </ul>
            </div>
          )}

          {data.qualityAssessment && (
            <div>
              <p className="font-semibold mb-1">Quality Assessment</p>
              <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                {data.qualityAssessment}
              </p>
            </div>
          )}

          {data.challenges && data.challenges.length > 0 && (
            <div>
              <p className="font-semibold text-orange-500 mb-1">Challenges</p>
              <ul className="list-disc list-inside space-y-1">
                {data.challenges.map((challenge, idx) => (
                  <li key={idx} className="text-sm">{challenge}</li>
                ))}
              </ul>
            </div>
          )}

          {data.keyInsights && (
            <div>
              <p className="font-semibold mb-1">Key Insights</p>
              <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                {data.keyInsights}
              </p>
            </div>
          )}

          {data.improvementAreas && data.improvementAreas.length > 0 && (
            <div>
              <p className="font-semibold text-yellow-500 mb-1">Areas for Improvement</p>
              <ul className="list-disc list-inside space-y-1">
                {data.improvementAreas.map((area, idx) => (
                  <li key={idx} className="text-sm">{area}</li>
                ))}
              </ul>
            </div>
          )}

          {data.skillDevelopment && (
            <div>
              <p className="font-semibold mb-1">Skill Development</p>
              <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                {data.skillDevelopment}
              </p>
            </div>
          )}

          {data.learningProgress && (
            <div>
              <p className="font-semibold mb-1">Learning Progress</p>
              <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                {data.learningProgress}
              </p>
            </div>
          )}

          {data.recommendations && data.recommendations.length > 0 && (
            <div>
              <p className="font-semibold text-blue-500 mb-1">Recommendations</p>
              <ul className="list-disc list-inside space-y-1">
                {data.recommendations.map((rec, idx) => (
                  <li key={idx} className="text-sm">{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    );
  };

  const sectionClass = `p-6 rounded-lg border ${darkMode
    ? "bg-gray-900/70 border-gray-700"
    : "bg-white border-gray-200"
    }`;

  const reportSectionClass = `${sectionClass} mb-6`;

  // Helper function to render score breakdown table
  const renderScoreBreakdown = (scores, darkMode) => {
    if (!scores || Object.keys(scores).length === 0) return null;

    return (
      <div className="mt-3">
        <p className={`text-xs font-semibold mb-2 ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
          SCORE BREAKDOWN
        </p>
        <div className={`p-3 rounded-lg border ${darkMode ? "bg-gray-700/40 border-gray-600" : "bg-gray-50 border-gray-300"}`}>
          <table className="w-full text-xs">
            <thead>
              <tr className={`border-b ${darkMode ? "border-gray-600" : "border-gray-300"}`}>
                <th className={`text-left py-2 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                  Metric
                </th>
                <th className={`text-center py-2 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                  Score
                </th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(scores).map(([key, value], idx) => (
                <tr
                  key={key}
                  className={`border-b ${darkMode ? "border-gray-600/50" : "border-gray-200"
                    } ${idx % 2 === 0 ? (darkMode ? "bg-gray-800/20" : "bg-gray-100/50") : ""}`}
                >
                  <td className={`py-2 px-2 capitalize ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                    {key.replace(/_/g, " ")}
                  </td>
                  <td className={`py-2 px-2 text-center font-semibold ${value === 1 || value === true
                    ? "text-green-500"
                    : value === 0 || value === false
                      ? "text-red-500"
                      : darkMode
                        ? "text-yellow-400"
                        : "text-yellow-600"
                    }`}>
                    {typeof value === "boolean" ? (value ? "✓ Pass" : "✗ Fail") : value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${darkMode ? "bg-black/60" : "bg-black/30"
        } backdrop-blur-sm`}
      onClick={onClose}
    >
      <div
        className={`${themeColors.modal[
          darkMode ? "dark" : "light"
        ]} rounded-lg shadow-2xl max-w-[95vw] sm:max-w-[90vw] max-h-[90vh] overflow-y-auto custom-scroll`}
        onClick={(e) => e.stopPropagation()}

      >
        {/* Header */}
        <div
          className={"z-10 p-6"}
        >
          {/* Title */}
          <div className="flex justify-between items-center mb-3">
            <div>
              <h2
                className={`text-xl font-bold ${darkMode ? "text-cyan-400" : "text-cyan-900"
                  }`}
              >
                Performance Report
              </h2>
              <p className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                {new Date().toLocaleString()}
              </p>
            </div>
          </div>

          {/* User Info */}
          <div
            className={`rounded-md border p-3 ${darkMode
              ? "bg-gray-800/50 border-gray-700"
              : "bg-gray-100 border-gray-300"
              }`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                  Username
                </p>
                <p
                  className={`text-sm font-semibold ${darkMode ? "text-white" : "text-gray-900"
                    }`}
                >
                  {userData.username}
                </p>
              </div>

              <div>
                <p className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                  Email
                </p>
                <p
                  className={`text-sm font-semibold ${darkMode ? "text-white" : "text-gray-900"
                    }`}
                >
                  {userData.email}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-8">
          {/* Radar Chart Section */}
          <div className={reportSectionClass}>
            <h3
              className={`text-xl font-bold mb-6 ${darkMode ? "text-purple-300" : "text-purple-800"
                }`}
            >
              Performance Metrics Overview
            </h3>
            <UserRadarChart userId={userData.id} darkMode={darkMode} latest={true} />
          </div>

          {/* MCQ Report */}
          {report?.mcq && renderSection(
            "MCQ Assessment Analysis",
            report.mcq,
            <FileText className="w-5 h-5 text-blue-500" />,
            darkMode ? "text-blue-400" : "text-blue-700"
          )}

          {/* Subjective Report */}
          {report?.subjective && renderSection(
            "Subjective Assessment Analysis",
            report.subjective,
            <FileText className="w-5 h-5 text-green-500" />,
            darkMode ? "text-green-400" : "text-green-700"
          )}

          {/* Game Report */}
          {report?.game && renderSection(
            "Game Assessment Analysis",
            report.game,
            <FileText className="w-5 h-5 text-orange-500" />,
            darkMode ? "text-orange-400" : "text-orange-700"
          )}

          {/* Overall Analysis */}
          {report?.overallAnalysis && renderSection(
            "Overall Performance Analysis",
            report.overallAnalysis,
            <FileText className="w-5 h-5 text-purple-500" />,
            darkMode ? "text-purple-400" : "text-purple-700"
          )}

          {/* Statistics Cards */}

          {/* Detailed Attempts Section */}
          {(stats?.mcqData?.length > 0 || stats?.subjectiveData?.length > 0 || stats?.gameData?.length > 0) && (
            <div className={`${reportSectionClass} border-2 ${darkMode ? "border-purple-600/50" : "border-purple-300"}`}>
              <h3
                className={`text-2xl font-bold mb-6 ${darkMode ? "text-purple-300" : "text-purple-800"
                  }`}
              >
                Detailed Attempt Records
              </h3>

              {/* MCQ Attempts */}
              {stats?.mcqData?.length > 0 && (
                <div className="mb-8">
                  <h4 className={`text-lg font-bold mb-4 flex items-center gap-2 ${darkMode ? "text-blue-400" : "text-blue-600"}`}>
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    MCQ Assessment Attempts ({stats.mcqData.length})
                  </h4>
                  <div className="space-y-4">
                    {stats.mcqData.map((attempt, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-lg border ${darkMode
                          ? "bg-gray-800/30 border-gray-700"
                          : "bg-blue-50 border-blue-200"
                          }`}
                      >
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                          <div>
                            <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              QUESTION #{attempt.questionSnapshot?.questionNum || idx + 1}
                            </p>
                            <p className={`text-sm mt-1 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                              {attempt.questionSnapshot?.questionText || "Question"}
                            </p>
                          </div>
                          <div>
                            <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              FOLDER
                            </p>
                            <p className={`text-sm mt-1 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                              {attempt.questionSnapshot?.folder?.name || "General"}
                            </p>
                          </div>
                          <div>
                            <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              RESULT
                            </p>
                            <p className={`text-sm font-bold mt-1 ${attempt.isCorrect ? "text-green-500" : "text-red-500"}`}>
                              {attempt.isCorrect ? "✓ Correct" : "✗ Incorrect"}
                            </p>
                          </div>
                        </div>

                        <div className={`border-t ${darkMode ? "border-gray-700" : "border-gray-300"} pt-3`}>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                                YOUR ANSWER
                              </p>
                              <p className={`mt-1 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                                {attempt.questionSnapshot?.options?.[attempt.selectedOptions?.[0]]?.text ||
                                  attempt.selectedOptions?.map(opt => attempt.questionSnapshot?.options?.[opt]?.text || `Option ${opt + 1}`).join(", ") ||
                                  "No answer selected"}
                              </p>
                            </div>
                            <div>
                              <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                                CORRECT ANSWER
                              </p>
                              <p className={`mt-1 text-green-500 font-semibold`}>
                                {attempt.questionSnapshot?.correctAnswers?.map(idx =>
                                  attempt.questionSnapshot?.options?.[idx]?.text || `Option ${idx + 1}`
                                ).join(", ") || "Not available"}
                              </p>
                            </div>
                          </div>

                          {attempt.questionSnapshot?.rationale && (
                            <div className="mt-3">
                              <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                                RATIONALE
                              </p>
                              <p className={`text-sm mt-1 ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                                {attempt.questionSnapshot.rationale}
                              </p>
                            </div>
                          )}

                          <p className={`text-xs mt-3 ${darkMode ? "text-gray-500" : "text-gray-500"}`}>
                            Attempted: {new Date(attempt.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subjective Attempts */}
              {stats?.subjectiveData?.length > 0 && (
                <div className="mb-8">
                  <h4 className={`text-lg font-bold mb-4 flex items-center gap-2 ${darkMode ? "text-green-400" : "text-green-600"}`}>
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    Subjective Assessment Attempts ({stats.subjectiveData.length})
                  </h4>
                  <div className="space-y-4">
                    {stats.subjectiveData.map((attempt, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-lg border ${darkMode
                          ? "bg-gray-800/30 border-gray-700"
                          : "bg-green-50 border-green-200"
                          }`}
                      >
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                          <div>
                            <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              QUESTION #{attempt.questionSnapshot?.questionNum || idx + 1}
                            </p>
                            <p className={`text-sm mt-1 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                              {attempt.questionSnapshot?.question || "Question"}
                            </p>
                          </div>
                          <div>
                            <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              FOLDER
                            </p>
                            <p className={`text-sm mt-1 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                              {attempt.questionSnapshot?.folder?.name || "General"}
                            </p>
                          </div>
                          <div>
                            <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              STATUS
                            </p>
                            <p className={`text-sm font-bold mt-1 ${attempt.assessment?.pass ? "text-green-500" : "text-orange-500"}`}>
                              {attempt.assessment?.pass ? "✓ Passed" : "✗ Not Passed"}
                            </p>
                          </div>
                        </div>

                        <div className={`border-t ${darkMode ? "border-gray-700" : "border-gray-300"} pt-3`}>
                          <div>
                            <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              ATTEMPT #{attempt.attempt}
                            </p>
                            <p className={`text-sm mt-1 ${darkMode ? "text-gray-300" : "text-gray-700"} whitespace-pre-wrap break-words`}>
                              {attempt.userAnswer}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3">
                            {attempt.assessment?.totalScore !== undefined && (
                              <div className={`p-2 rounded ${darkMode ? "bg-gray-700" : "bg-gray-200"}`}>
                                <p className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-600"}`}>Score</p>
                                <p className={`text-sm font-bold ${darkMode ? "text-white" : "text-gray-900"}`}>
                                  {attempt.assessment.totalScore}
                                </p>
                              </div>
                            )}
                            {attempt.assessment?.clarity !== undefined && (
                              <div className={`p-2 rounded ${darkMode ? "bg-gray-700" : "bg-gray-200"}`}>
                                <p className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-600"}`}>Clarity</p>
                                <p className={`text-sm font-bold ${darkMode ? "text-white" : "text-gray-900"}`}>
                                  {attempt.assessment.clarity}
                                </p>
                              </div>
                            )}
                            {attempt.assessment?.accuracy !== undefined && (
                              <div className={`p-2 rounded ${darkMode ? "bg-gray-700" : "bg-gray-200"}`}>
                                <p className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-600"}`}>Accuracy</p>
                                <p className={`text-sm font-bold ${darkMode ? "text-white" : "text-gray-900"}`}>
                                  {attempt.assessment.accuracy}
                                </p>
                              </div>
                            )}
                            {attempt.assessment?.completeness !== undefined && (
                              <div className={`p-2 rounded ${darkMode ? "bg-gray-700" : "bg-gray-200"}`}>
                                <p className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-600"}`}>Completeness</p>
                                <p className={`text-sm font-bold ${darkMode ? "text-white" : "text-gray-900"}`}>
                                  {attempt.assessment.completeness}
                                </p>
                              </div>
                            )}
                          </div>

                          {renderScoreBreakdown(attempt.assessment?.scores, darkMode)}

                          {attempt.assessment?.feedback && (
                            <div className="mt-3">
                              <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                                FEEDBACK
                              </p>
                              <p className={`text-sm mt-1 ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                                {attempt.assessment.feedback}
                              </p>
                            </div>
                          )}

                          <p className={`text-xs mt-3 ${darkMode ? "text-gray-500" : "text-gray-500"}`}>
                            Attempted: {new Date(attempt.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Game Attempts */}
              {stats?.gameData?.length > 0 && (
                <div>
                  <h4 className={`text-lg font-bold mb-4 flex items-center gap-2 ${darkMode ? "text-orange-400" : "text-orange-600"}`}>
                    <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                    Game Assessment Attempts ({stats.gameData.length})
                  </h4>
                  <div className="space-y-4">
                    {stats.gameData.map((attempt, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-lg border ${darkMode
                          ? "bg-gray-800/30 border-gray-700"
                          : "bg-orange-50 border-orange-200"
                          }`}
                      >
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                          <div>
                            <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              LEVEL #{attempt.levelSnapshot?.levelNum || idx + 1}
                            </p>
                            <p className={`text-sm mt-1 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                              {attempt.levelSnapshot?.levelName || "Level"}
                            </p>
                          </div>
                          <div>
                            <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              FOLDER
                            </p>
                            <p className={`text-sm mt-1 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                              {attempt.levelSnapshot?.folder?.name || "General"}
                            </p>
                          </div>
                          <div>
                            <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              STATUS
                            </p>
                            <p className={`text-sm font-bold mt-1 ${attempt.assessment?.pass ? "text-green-500" : "text-orange-500"}`}>
                              {attempt.assessment?.pass ? "✓ Passed" : "✗ Not Passed"}
                            </p>
                          </div>
                        </div>

                        <div className={`border-t ${darkMode ? "border-gray-700" : "border-gray-300"} pt-3`}>
                          {attempt.levelSnapshot?.description && (
                            <div className="mb-3">
                              <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                                DESCRIPTION
                              </p>
                              <p className={`text-sm mt-1 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                                {attempt.levelSnapshot.description}
                              </p>
                            </div>
                          )}

                          {attempt.levelSnapshot?.task && (
                            <div className="mb-3">
                              <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                                TASK
                              </p>
                              <p className={`text-sm mt-1 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                                {attempt.levelSnapshot.task}
                              </p>
                            </div>
                          )}

                          <div className="mb-3">
                            <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              ATTEMPT #{attempt.attempt}
                            </p>
                            <p className={`text-sm mt-1 ${darkMode ? "text-gray-300" : "text-gray-700"} whitespace-pre-wrap break-words`}>
                              {attempt.userAnswer}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                            {attempt.assessment?.totalScore !== undefined && (
                              <div className={`p-2 rounded ${darkMode ? "bg-gray-700" : "bg-gray-200"}`}>
                                <p className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-600"}`}>Score</p>
                                <p className={`text-sm font-bold ${darkMode ? "text-white" : "text-gray-900"}`}>
                                  {attempt.assessment.totalScore}
                                </p>
                              </div>
                            )}
                            {attempt.assessment?.creativity !== undefined && (
                              <div className={`p-2 rounded ${darkMode ? "bg-gray-700" : "bg-gray-200"}`}>
                                <p className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-600"}`}>Creativity</p>
                                <p className={`text-sm font-bold ${darkMode ? "text-white" : "text-gray-900"}`}>
                                  {attempt.assessment.creativity}
                                </p>
                              </div>
                            )}
                            {attempt.assessment?.problem_solving !== undefined && (
                              <div className={`p-2 rounded ${darkMode ? "bg-gray-700" : "bg-gray-200"}`}>
                                <p className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-600"}`}>Problem Solving</p>
                                <p className={`text-sm font-bold ${darkMode ? "text-white" : "text-gray-900"}`}>
                                  {attempt.assessment.problem_solving}
                                </p>
                              </div>
                            )}
                            {attempt.assessment?.implementation !== undefined && (
                              <div className={`p-2 rounded ${darkMode ? "bg-gray-700" : "bg-gray-200"}`}>
                                <p className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-600"}`}>Implementation</p>
                                <p className={`text-sm font-bold ${darkMode ? "text-white" : "text-gray-900"}`}>
                                  {attempt.assessment.implementation}
                                </p>
                              </div>
                            )}
                          </div>

                          {renderScoreBreakdown(attempt.assessment?.scores, darkMode)}

                          {attempt.assessment?.feedback && (
                            <div className="mt-3">
                              <p className={`text-xs font-semibold ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                                FEEDBACK
                              </p>
                              <p className={`text-sm mt-1 ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                                {attempt.assessment.feedback}
                              </p>
                            </div>
                          )}

                          <p className={`text-xs mt-3 ${darkMode ? "text-gray-500" : "text-gray-500"}`}>
                            Attempted: {new Date(attempt.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ReportView;
