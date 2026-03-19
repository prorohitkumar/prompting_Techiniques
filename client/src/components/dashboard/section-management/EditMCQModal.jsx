import { useState, useEffect } from "react";
import ReactDOM from "react-dom";
import ModalContainer from "../../ui/ModalContainer";
import Button from "../../ui/Button";
import CancelButton from "../../ui/CancelButton";
import AppNotification from "../../ui/AppNotification";
import StatusCheckbox from "../../ui/StatusCheckbox";
import api from "../../../services/api";
import { apiEndpoints } from "../../../apiEndpoints";
import { useDarkMode } from "../../../context/DarkModeContext";
import { X, AlertTriangle } from "lucide-react";

const EditMCQModal = ({
    isOpen,
    onClose,
    onRefresh,
    editingMCQ,
    folderId,
    existingData = []
}) => {
    const { darkMode } = useDarkMode();
    const [form, setForm] = useState({
        questionNum: 1,
        question: "",
        options: ["", ""],
        correctAnswers: [],
        rationale: "",
        diagnosticMetric: "",
        questionType: "single", // "single" = MCQ, "multiple" = MSQ
        bloomsLevel: "",
    });
    const [diagnosticMetrics, setDiagnosticMetrics] = useState([]);
    const [notification, setNotification] = useState(null);
    const [loading, setLoading] = useState(false);
    const [duplicateNumError, setDuplicateNumError] = useState("");

    // Bloom's Taxonomy options based on your Mongoose Schema
    const bloomsOptions = [
        { value: "remember", label: "Remember" },
        { value: "understand", label: "Understand" },
        { value: "apply", label: "Apply" },
        { value: "analyze", label: "Analyze" },
        { value: "evaluate", label: "Evaluate" },
    ];

    // Fetch diagnostic metrics when modal opens
    useEffect(() => {
        if (!isOpen) return;
        (async () => {
            try {
                const res = await api.get(apiEndpoints.GET_DIAGNOSTIC_METRICS);
                setDiagnosticMetrics(res.data || []);
            } catch (err) {
                console.error("Failed to load diagnostic metrics:", err);
                setNotification({
                    message: "Failed to load diagnostic metrics.",
                    type: "error",
                });
            }
        })();
    }, [isOpen]);

    // Prefill form in edit mode
    useEffect(() => {
        if (editingMCQ) {
            setForm({
                questionNum: editingMCQ.questionNum || 1,
                question: editingMCQ.question || "",
                options: editingMCQ.options?.map((o) => o.text) || ["", ""],
                correctAnswers: editingMCQ.correctAnswers || [],
                rationale: editingMCQ.rationale || "",
                diagnosticMetric: editingMCQ.diagnosticMetric || "",
                questionType: editingMCQ.questionType || "single",
                bloomsLevel: editingMCQ.bloomsLevel || "remember",
            });
        } else {
            setForm({
                questionNum: 1,
                question: "",
                options: ["", ""],
                correctAnswers: [],
                rationale: "",
                diagnosticMetric: "",
                questionType: "single",
                bloomsLevel: "remember",
            });
        }
        setNotification(null);
    }, [editingMCQ, isOpen]);

    // Auto-set next question number when creating new question
    useEffect(() => {
        if (!isOpen || editingMCQ || !existingData) return;

        const maxNum =
            existingData.length > 0
                ? Math.max(...existingData.map((q) => q.questionNum || 0))
                : 0;

        setForm((prev) => ({ ...prev, questionNum: maxNum + 1 }));
    }, [isOpen, editingMCQ, existingData]);

    // Option handlers
    const handleOptionChange = (i, value) => {
        const opts = [...form.options];
        opts[i] = value;
        setForm({ ...form, options: opts });
    };

    const handleAddOption = () =>
        setForm({ ...form, options: [...form.options, ""] });

    const handleRemoveOption = (i) =>
        setForm({
            ...form,
            options: form.options.filter((_, idx) => idx !== i),
            correctAnswers: form.correctAnswers.filter((idx) => idx !== i),
        });

    // Mark correct toggle (depends on single/multiple)
    const handleToggleCorrect = (i) => {
        if (form.questionType === "single") {
            setForm({ ...form, correctAnswers: [i] });
        } else {
            const already = form.correctAnswers.includes(i);
            const newCorrect = already
                ? form.correctAnswers.filter((idx) => idx !== i)
                : [...form.correctAnswers, i];
            setForm({ ...form, correctAnswers: newCorrect });
        }
    };

    // Submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        setNotification(null);

        if (
            !form.question.trim() ||
            form.options.some((o) => !o.trim()) ||
            form.options.length < 2 ||
            form.correctAnswers.length === 0 ||
            !form.rationale ||
            !form.diagnosticMetric ||
            !form.bloomsLevel // Validation check
        ) {
            setNotification({
                message:
                    "Please fill all required fields, select a Bloom's level, and at least one correct answer.",
                type: "error",
            });
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...form,
                folder: (folderId?.isMaster && editingMCQ?.folder)
                    ? (editingMCQ.folder?._id || editingMCQ.folder)
                    : (folderId?._id || folderId),
            };

            let res;
            if (editingMCQ?._id) {
                res = await api.put(
                    apiEndpoints.MCQ_QUESTION(editingMCQ._id),
                    payload
                );
            } else {
                res = await api.post(apiEndpoints.ADD_MCQ_QUESTION, payload);
            }

            const successMsg = editingMCQ
                ? "MCQ updated successfully!"
                : "MCQ created successfully!";

            setNotification({ message: successMsg, type: "success" });

            setTimeout(() => {
                onRefresh?.();
                onClose?.();
            }, 1300);
        } catch (err) {
            console.error("❌ Failed to save MCQ:", err);
            const backendMsg =
                err?.response?.data?.error ||
                err?.response?.data?.message ||
                "Failed to save MCQ. Please try again.";
            setNotification({ message: backendMsg, type: "error" });
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return ReactDOM.createPortal(
        <ModalContainer
            open={isOpen}
            onClose={onClose}
            title={editingMCQ ? "Edit MCQ / MSQ Question" : "Create MCQ / MSQ Question"}
            darkMode={darkMode}
            width="max-sm:w-[100vw] max-w-5xl w-full"
        >
            {notification && (
                <AppNotification
                    {...notification}
                    duration={1600}
                    onClose={() => setNotification(null)}
                />
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Question text */}
                <div>
                    <label className="block font-medium text-sm mb-1">
                        Question Text <span className="text-red-500">*</span>
                    </label>
                    <textarea
                        rows={5}
                        value={form.question}
                        onChange={(e) => setForm({ ...form, question: e.target.value })}
                        placeholder="Enter your question..."
                        className={`w-full p-3 rounded-md custom-scroll border focus:ring-2 focus:ring-blue-500 ${darkMode
                            ? "border-gray-700 bg-[#22272e66] text-gray-100"
                            : "border-gray-300 bg-white text-gray-900"
                            }`}
                        required
                    />
                </div>

                {/* Answer type */}
                <div>
                    <label className="block font-medium text-sm mb-2">
                        Answer Type <span className="text-red-500">*</span>
                    </label>
                    <div className="flex items-center gap-6">
                        <StatusCheckbox
                            id="single"
                            type="radio"
                            checked={form.questionType === "single"}
                            onChange={() =>
                                setForm({
                                    ...form,
                                    questionType: "single",
                                    correctAnswers: [],
                                })
                            }
                            label="Single Correct (MCQ)"
                            darkMode={darkMode}
                        />
                        <StatusCheckbox
                            id="multiple"
                            type="radio"
                            checked={form.questionType === "multiple"}
                            onChange={() =>
                                setForm({
                                    ...form,
                                    questionType: "multiple",
                                    correctAnswers: [],
                                })
                            }
                            label="Multiple Correct (MSQ)"
                            darkMode={darkMode}
                        />
                    </div>
                </div>

                {/* Options section */}
                <div>
                    <label className="block font-medium text-sm mb-2">
                        Options <span className="text-red-500">*</span>
                    </label>

                    <div className="space-y-3">
                        {form.options.map((opt, i) => {
                            const isCorrect = form.correctAnswers.includes(i);

                            return (
                                <div
                                    key={i}
                                    className={`flex flex-wrap sm:flex-nowrap items-center gap-3 p-3 rounded-lg border ${darkMode ? "bg-[#1d2229] border-gray-700" : "bg-gray-50 border-gray-200"
                                        }`}
                                >
                                    <input
                                        type="text"
                                        value={opt}
                                        onChange={(e) => handleOptionChange(i, e.target.value)}
                                        placeholder={`Option ${i + 1}`}
                                        className={`flex-1 w-full sm:w-auto min-w-[140px] px-3 py-2 rounded-md border focus:ring-2 focus:ring-blue-500 ${darkMode
                                            ? "border-gray-700 bg-[#2b323b] text-gray-100"
                                            : "border-gray-300 bg-white text-gray-900"
                                            }`}
                                        required
                                    />
                                    <div className="flex items-center justify-start sm:justify-center min-w-[115px]">
                                        <StatusCheckbox
                                            id={`opt-${i}`}
                                            type={form.questionType === "single" ? "radio" : "checkbox"}
                                            name="mcq-options"
                                            checked={isCorrect}
                                            onChange={() => handleToggleCorrect(i)}
                                            darkMode={darkMode}
                                        />

                                        <label
                                            htmlFor={`opt-${i}`}
                                            className={`ml-2 text-sm font-medium transition-colors duration-200 cursor-pointer ${isCorrect
                                                ? darkMode
                                                    ? "text-emerald-400"
                                                    : "text-emerald-600"
                                                : darkMode
                                                    ? "text-gray-400"
                                                    : "text-gray-600"
                                                }`}
                                            style={{
                                                width: "80px",
                                                display: "inline-block",
                                                textAlign: "left"
                                            }}
                                        >
                                            {isCorrect ? "Correct" : "Incorrect"}
                                        </label>
                                    </div>

                                    {form.options.length > 2 && (
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveOption(i)}
                                            className="text-red-500 hover:text-red-600 sm:px-2 mt-2 sm:mt-0"
                                            title="Remove option"
                                        >
                                            <X size={18} />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={handleAddOption}
                        className="mt-3 text-sm font-medium text-blue-500 hover:text-blue-400"
                    >
                        + Add Option
                    </button>
                </div>

                {/* Rationale */}
                <div>
                    <label className="block font-medium text-sm mb-1">
                        Rationale / Explanation <span className="text-red-500">*</span>
                    </label>
                    <textarea
                        rows={4}
                        value={form.rationale}
                        onChange={(e) => setForm({ ...form, rationale: e.target.value })}
                        placeholder="Explain why this is the correct answer..."
                        className={`w-full p-3 rounded-md border focus:ring-2 focus:ring-blue-500 ${darkMode
                            ? "border-gray-700 bg-[#22272e66] text-gray-100"
                            : "border-gray-300 bg-white text-gray-900"
                            }`}
                        required
                    />
                </div>

                {/* Evaluation Metric & Bloom's Taxonomy Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Diagnostic Metric (Sub-dimension) */}
                    <div>
                        <label className="block font-medium text-sm mb-1">
                            Sub-dimension <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={form.diagnosticMetric}
                            onChange={(e) =>
                                setForm({ ...form, diagnosticMetric: e.target.value })
                            }
                            className={`w-full p-3 rounded-md font-mono tracking-tight  border focus:ring-2 focus:ring-blue-500 ${darkMode
                                ? "border-gray-700 bg-[#22272e66] text-gray-100"
                                : "border-gray-300 bg-white text-gray-900"
                                }`}
                            required
                        >
                            <option value="" className={darkMode ? "bg-[#1b1b1d]" : "bg-white"}>
                                -- Select Sub-dimension --
                            </option>
                            {diagnosticMetrics.map((m) => {
                                const columnWidth = 20;
                                const padding = Math.max(2, columnWidth - m.name.length);
                                const spacing = "\u00A0".repeat(padding);

                                return (
                                    <option
                                        key={m._id}
                                        value={m._id}
                                        className={darkMode ? "bg-[#1b1b1d]" : "bg-white"}
                                    >
                                        {m.name}{spacing}Dimension - {m.dimensions}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    {/* NEW: Bloom's Taxonomy Level */}
                    <div>
                        <label className="block font-medium text-sm mb-1">
                            Bloom's Taxonomy Level <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={form.bloomsLevel}
                            onChange={(e) =>
                                setForm({ ...form, bloomsLevel: e.target.value })
                            }
                            className={`w-full p-3 rounded-md font-mono tracking-tight border focus:ring-2 focus:ring-blue-500 ${darkMode
                                ? "border-gray-700 bg-[#22272e66] text-gray-100"
                                : "border-gray-300 bg-white text-gray-900"
                                }`}
                            required
                        >
                            <option value="" className={darkMode ? "bg-[#1b1b1d]" : "bg-white"}>
                                -- Select Bloom's Taxonomy Level --
                            </option>
                            {bloomsOptions.map((opt) => (
                                <option key={opt.value} value={opt.value} className={darkMode ? "bg-[#1b1b1d]" : "bg-white"}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t border-gray-700/20 mt-6">
                    <Button loading={loading} type="submit">
                        {editingMCQ ? "Save Changes" : "Add Question"}
                    </Button>
                    <CancelButton onClick={onClose} />
                </div>
            </form>
        </ModalContainer>,
        document.body
    );
};

export default EditMCQModal;