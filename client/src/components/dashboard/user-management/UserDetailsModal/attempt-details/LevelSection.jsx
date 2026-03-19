import { useState, useEffect } from "react";
import { CheckCircle, XCircle, ClipboardList } from "lucide-react";
import api from "../../../../../services/api.js";
import { apiEndpoints } from "../../../../../apiEndpoints.js";
import CriteriaPopover from "../../../../CriteriaPopover.jsx";

export default function LevelSection({ data, darkMode, metrics }) {
    const [imageSrc, setImageSrc] = useState(null);
    const { level, assessment, userAnswer } = data || {};

    const normalize = (str = "") => str.toLowerCase().replace(/\s+/g, "");
    const getMetricInfo = (key) => {
        const match = metrics.find((m) => normalize(m.name) === normalize(key));
        return (
            match || {
                name: key,
                category: "optional",
                description: "No description available.",
            }
        );
    };

    useEffect(() => {
        const loadImage = async () => {
            const img = level?.image;

            if (!img) {
                setImageSrc(null);
                return;
            }

            // CASE 1: image is already a base64 string
            if (typeof img === "string" && img.startsWith("data:")) {
                setImageSrc(img);
                return;
            }

            // CASE 2: image is a plain ID string
            if (typeof img === "string") {
                try {
                    const res = await api.get(apiEndpoints.GET_LEVEL_IMAGE(img));
                    const { mimeType, data } = res.data;
                    setImageSrc(`data:${mimeType};base64,${data}`);
                } catch {
                    setImageSrc(null);
                }
                return;
            }

            // CASE 3: image is an object with an id field
            if (typeof img === "object" && img.id) {
                try {
                    const res = await api.get(apiEndpoints.GET_LEVEL_IMAGE(img.id));
                    const { mimeType, data } = res.data;
                    setImageSrc(`data:${mimeType};base64,${data}`);
                } catch {
                    setImageSrc(null);
                }
                return;
            }

            // Fallback
            setImageSrc(null);
        };

        loadImage();
    }, [level]);

    return (
        <div className="space-y-6">
            {/* Level Info (Header + Image + Description) */}
            {level && (
                <div
                    className={`overflow-hidden rounded-lg border shadow-sm ${darkMode ? "bg-gray-800/70 border-gray-700" : "bg-gray-50 border-gray-200"
                        }`}
                >
                    <div className="p-5 space-y-4">
                        {/* Big Level Image */}
                        {imageSrc && (
                            <div
                                className={`w-full overflow-hidden rounded-md border ${darkMode ? "border-gray-700" : "border-gray-200"
                                    }`}
                            >
                                <img
                                    src={imageSrc}
                                    alt={level.levelName}
                                    className="w-full max-h-[400px] object-contain sm:object-cover"
                                />
                            </div>
                        )}

                        {/* Title + Description */}
                        <div className="space-y-2">
                            <h3 className="text-xl font-semibold text-indigo-500">
                                {level.levelName || `Level ${level.levelNum}`}
                            </h3>

                            {level.description && (
                                <p
                                    className={`text-sm leading-relaxed ${darkMode ? "text-gray-300" : "text-gray-700"
                                        }`}
                                    style={{ whiteSpace: "pre-line" }}
                                >
                                    {level.description}
                                </p>
                            )}
                        </div>

                        {/* Separate Task Block */}
                        {level.task && (
                            <div
                                className={`flex items-start gap-3 p-4 rounded-md border-l-3 ${darkMode
                                    ? "bg-amber-900/30 border-l-amber-400 text-amber-200"
                                    : "bg-amber-50 border-l-amber-400 text-amber-800"
                                    }`}
                            >
                                <ClipboardList
                                    className={`w-5 h-5 mt-0.5 flex-shrink-0 ${darkMode ? "text-amber-400" : "text-amber-500"
                                        }`}
                                />
                                <div className="text-sm leading-relaxed whitespace-pre-line">
                                    <span
                                        className={`font-semibold ${darkMode ? "text-amber-400" : "text-amber-700"
                                            } mr-1`}
                                    >
                                        Task:
                                    </span>
                                    {level.task}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}


            {/* User Answer */}
            {userAnswer && (
                <div>
                    <h4 className="font-semibold mb-2 text-indigo-500">User Answer</h4>
                    <div
                        className={`text-sm p-3 rounded-md border ${darkMode
                            ? "bg-gray-800 border-gray-700"
                            : "bg-gray-50 border-gray-200"
                            }`}
                    >
                        {userAnswer}
                    </div>
                </div>
            )}

            {/* Feedback */}
            {assessment?.feedback && (
                <div>
                    <h4 className="font-semibold mb-2 text-amber-500">Feedback</h4>
                    <p
                        className={`text-sm p-3 rounded-md border leading-relaxed ${darkMode
                            ? "bg-gray-800 border-gray-700"
                            : "bg-gray-50 border-gray-200"
                            }`}
                    >
                        {assessment.feedback}
                    </p>
                </div>
            )}

            {/* Score Breakdown */}
            {assessment?.scores && (
                <div>
                    <h4 className="font-semibold mb-3 text-purple-500">Score Breakdown</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 text-sm relative">
                        {Object.entries(assessment.scores).map(([key, val]) => {
                            const metric = getMetricInfo(key);
                            const passed = val === 1 || val === true;
                            const required = metric.category === "required";

                            return (
                                <CriteriaPopover
                                    key={key}
                                    label={metric.name}
                                    criteriaKey={metric.name}
                                    description={metric.description}
                                >
                                    <div
                                        className={`relative p-4 rounded-lg border shadow-sm flex flex-col justify-between transition-all group select-none ${darkMode
                                            ? "bg-gray-800 border-gray-700 text-gray-100 hover:bg-gray-750"
                                            : "bg-white border-gray-200 text-gray-800 hover:bg-gray-100"
                                            }`}
                                    >
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <div className="font-semibold capitalize">{metric.name}</div>
                                                <div
                                                    className={`text-xs italic ${required
                                                        ? darkMode
                                                            ? "text-blue-400"
                                                            : "text-blue-600"
                                                        : darkMode
                                                            ? "text-gray-400"
                                                            : "text-gray-500"
                                                        }`}
                                                >
                                                    {required ? "Required" : "Optional"}
                                                </div>
                                            </div>
                                            <div
                                                className={`w-5 h-5 flex items-center justify-center rounded-full ${passed
                                                    ? darkMode
                                                        ? "text-emerald-400"
                                                        : "text-emerald-600"
                                                    : darkMode
                                                        ? "text-red-400"
                                                        : "text-red-600"
                                                    }`}
                                            >
                                                {passed ? (
                                                    <CheckCircle className="w-4 h-4" />
                                                ) : (
                                                    <XCircle className="w-4 h-4" />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </CriteriaPopover>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Strengths */}
            {assessment?.strengths?.length > 0 && (
                <div>
                    <h4 className="font-semibold mb-2 text-emerald-500">Strengths</h4>
                    <ul
                        className={`list-disc pl-6 text-sm p-3 rounded-md border ${darkMode
                            ? "bg-gray-800 border-gray-700"
                            : "bg-gray-50 border-gray-200"
                            }`}
                    >
                        {assessment.strengths.map((s, i) => (
                            <li key={i}>{s}</li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Improvements */}
            {assessment?.improvements?.length > 0 && (
                <div>
                    <h4 className="font-semibold mb-2 text-red-500">Improvements</h4>
                    <ul
                        className={`list-disc pl-6 text-sm p-3 rounded-md border ${darkMode
                            ? "bg-gray-800 border-gray-700"
                            : "bg-gray-50 border-gray-200"
                            }`}
                    >
                        {assessment.improvements.map((s, i) => (
                            <li key={i}>{s}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
