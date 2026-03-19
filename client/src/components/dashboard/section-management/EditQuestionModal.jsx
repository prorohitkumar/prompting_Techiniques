import { useState, useEffect } from "react";
import ReactDOM from "react-dom";
import { useDarkMode } from "../../../context/DarkModeContext.jsx";
import AppNotification from "../../ui/AppNotification.jsx";
import api from "../../../services/api.js";
import Button from "../../ui/Button.jsx";
import CancelButton from "../../ui/CancelButton.jsx";
import ModalContainer from "../../ui/ModalContainer.jsx";
import { apiEndpoints } from "../../../apiEndpoints.js";
import SystemPromptsFilterPanel from "./SystemPromptsFilterPanel.jsx";
import SystemPromptsTable from "./SystemPromptsTable.jsx";
import { AlertTriangle, X } from "lucide-react";

const EditQuestionModal = ({
  isOpen,
  onClose,
  onRefresh,
  editingQuestion,
  setEditingQuestion,
  folderId,
  existingData = [],
}) => {
  const { darkMode } = useDarkMode();
  const [formData, setFormData] = useState({
    question: "",
    questionNum: "",
    expectedPoints: [""],
  });

  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [duplicateNumError, setDuplicateNumError] = useState("");
  const [questionsInFolder, setQuestionsInFolder] = useState([]);
  const [allPrompts, setAllPrompts] = useState([]);
  const [filteredPrompts, setFilteredPrompts] = useState([]);
  const [folders, setFolders] = useState([]);
  const originalPromptId = editingQuestion?.systemPrompt?._id || null;
  const [page, setPage] = useState(1);
  const [selectedPromptId, setSelectedPromptId] = useState(
    editingQuestion?.systemPrompt?._id || null
  );
  const ITEMS_PER_PAGE = 10;

  // Fetch prompts and folders
  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      try {
        const [promptsRes, foldersRes] = await Promise.all([
          api.get(apiEndpoints.SYSTEM_PROMPTS),
          api.get(apiEndpoints.FOLDERS),
        ]);

        const prompts = promptsRes.data || [];
        const folderList = (foldersRes.data || []).filter((f) =>
          ["prompt"].includes(f.area)
        );

        setAllPrompts(prompts);
        setFolders(folderList);
      } catch (error) {
        console.error("Failed to fetch prompts:", error);
      }
    })();
  }, [isOpen]);

  // Fetch questions & set form
  useEffect(() => {
    async function fetchQuestions() {
      if (!folderId) return;
      try {
        const currentFolderId = folderId?._id || folderId;
        const res = await api.get(
          apiEndpoints.GET_ALL_SUBJECTIVE_QUESTIONS + `?folder=${currentFolderId}`
        );
        setQuestionsInFolder(res.data || []);
      } catch (error) {
        setQuestionsInFolder([]);
      }
    }

    fetchQuestions();

    if (editingQuestion) {
      setFormData({
        question: editingQuestion.question || "",
        questionNum: editingQuestion.questionNum || 1,
        expectedPoints: editingQuestion.expectedPoints?.length
          ? editingQuestion.expectedPoints
          : [""],
      });

      // Only reset selectedPromptId if systemPrompt is explicitly provided
      if (editingQuestion.systemPrompt?._id) {
        setSelectedPromptId(editingQuestion.systemPrompt._id);
      }
    } else {
      setFormData({ question: "", questionNum: 1, expectedPoints: [""] });
      setSelectedPromptId(null);
    }

    setNotification(null);
    setDuplicateNumError("");
  }, [editingQuestion, isOpen, folderId]);

  // Auto-set next question number when creating new question
  useEffect(() => {
    if (!isOpen || editingQuestion || !existingData) return;

    const maxNum =
      existingData.length > 0
        ? Math.max(...existingData.map((q) => q.questionNum || 0))
        : 0;

    setFormData((prev) => ({
      ...prev,
      questionNum: maxNum + 1,
    }));
  }, [isOpen, editingQuestion, existingData]);

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    let newValue = value;

    if (name === "questionNum") {
      if (value === "") {
        newValue = "";
      } else {
        newValue = Math.max(1, parseInt(value) || 1);
      }

      // Detect duplicates
      const duplicate = existingData.some(
        (q) =>
          q.questionNum === newValue &&
          (!editingQuestion || q._id !== editingQuestion._id)
      );

      setDuplicateNumError(
        duplicate
          ? `Question number ${newValue} already exists in this folder.`
          : ""
      );
    }

    setFormData({ ...formData, [name]: newValue });
  };

  const handleExpectedPointChange = (index, value) => {
    const updated = [...formData.expectedPoints];
    updated[index] = value;
    setFormData({ ...formData, expectedPoints: updated });
  };

  const addExpectedPoint = () => {
    setFormData({
      ...formData,
      expectedPoints: [...formData.expectedPoints, ""],
    });
  };

  const removeExpectedPoint = (index) => {
    const updated = formData.expectedPoints.filter((_, i) => i !== index);
    setFormData({ ...formData, expectedPoints: updated.length ? updated : [""] });
  };

  // Handle save (main change here)
  const handleSubmit = async (e) => {
    e.preventDefault();

    const questionStr = String(formData.question ?? "");
    const questionNumVal = Number(formData.questionNum);

    if (
      !questionStr.trim() ||
      !questionNumVal
    ) {
      setNotification({
        message: "Please fill in all required fields",
        type: "error",
      });
      return;
    }

    if (!formData.expectedPoints) {
      setNotification({ message: "Expected points are required", type: "error" });
      return;
    }

    const duplicate = questionsInFolder.some(
      (q) =>
        q.questionNum === questionNumVal &&
        (!editingQuestion || q._id !== editingQuestion._id)
    );
    if (duplicate) {
      setDuplicateNumError("This question number already exists in this folder.");
      setNotification({
        message: "Duplicate question number in this folder",
        type: "error",
      });
      return;
    }

    setLoading(true);

    try {
      const payload = {
        questionNum: questionNumVal,
        question: questionStr.trim(),
        folder: (folderId?.isMaster && editingQuestion?.folder)
          ? (editingQuestion.folder?._id || editingQuestion.folder)
          : (folderId?._id || folderId),
        expectedPoints: formData.expectedPoints.map((p) => p.trim()).filter(Boolean),
      };

      const isEditMode = editingQuestion && (editingQuestion._id || editingQuestion.id);
      let questionId = editingQuestion?._id;

      // Save or update the question
      if (isEditMode) {
        const id = editingQuestion._id || editingQuestion.id;
        await api.put(apiEndpoints.SUBJECTIVE_QUESTION(id), payload);
        questionId = id;
      } else {
        const res = await api.post(apiEndpoints.ADD_SUBJECTIVE_QUESTION, payload);
        questionId = res.data?._id;
      }

      // Attach the selected system prompt (only if one is chosen)

      try {
        const finalPromptId =
          selectedPromptId !== null && selectedPromptId !== undefined
            ? selectedPromptId
            : originalPromptId;

        // Only call API if prompt link changed
        if (finalPromptId !== originalPromptId) {
          await api.post(apiEndpoints.ATTACH_SYSTEM_PROMPT_TO_QUESTIONS, {
            systemPromptId: finalPromptId,
            questionIds: [questionId],
          });
        }
      } catch (error) {
        console.error("Failed to attach system prompt:", error);
        setNotification({
          message: "Question saved, but failed to link system prompt.",
          type: "error",
        });
      }

      setNotification({
        message: "Question saved successfully!",
        type: "success",
      });

      setTimeout(() => {
        onRefresh?.();
        if (typeof setEditingQuestion === "function") setEditingQuestion(null);
        onClose?.();
      }, 1200);
    } catch (error) {
      console.error("Failed to submit question:", error);
      setNotification({
        message: "Failed to submit question",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <ModalContainer
      open={isOpen}
      onClose={() => {
        onClose?.();
        if (typeof setEditingQuestion === "function") setEditingQuestion(null);
      }}
      darkMode={darkMode}
      title={editingQuestion ? "Edit Question" : "Create Question"}
      width="max-sm:w-[100vw] max-w-5xl w-full"

    >
      {/* AppNotification */}
      {notification && (
        <AppNotification
          message={notification.message}
          type={notification.type}
          duration={1400}
          onClose={() => setNotification(null)}
        />
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Question */}
        <div>
          <label htmlFor="question" className="block font-medium text-sm mb-1">
            Question <span className="text-red-500">*</span>
          </label>
          <textarea
            id="question"
            name="question"
            rows={7}
            value={formData.question}
            onChange={handleChange}
            placeholder="Enter your question here..."
            required
            className={`w-full p-3 custom-scroll rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[96px] ${darkMode
              ? "border-white/10 bg-[#22272e66] text-gray-100 placeholder-gray-400"
              : "border-gray-300 bg-white text-gray-900 placeholder-gray-400"
              }`}
          />
        </div>

        {/* Expected Points */}
        <div>
          <label className="block font-medium text-sm mb-1">
            Expected Points <span className="text-red-500">*</span> <span className="text-gray-400 text-xs">(Points that the learner's answer must cover)</span>
          </label>

          <div className="space-y-2">
            {formData.expectedPoints.map((point, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="text"
                  value={point}
                  onChange={(e) => handleExpectedPointChange(index, e.target.value)}
                  placeholder={`Point ${index + 1}`}
                  required
                  className={`flex-1 p-3 rounded-md border focus:outline-none ${darkMode
                    ? "border-white/10 bg-[#22272e66] text-gray-100 placeholder-gray-400"
                    : "border-gray-300 bg-white text-gray-900 placeholder-gray-400"
                    }`}
                />
                {formData.expectedPoints.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeExpectedPoint(index)}
                    className="px-2 cursor-pointer text-red-500 hover:text-red-600"
                  >
                    <X />
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              onClick={addExpectedPoint}
              className="text-indigo-600 text-sm font-medium mt-2 cursor-pointer"
            >
              + Add Point
            </button>
          </div>
        </div>


        {/* === SYSTEM PROMPTS FILTER & TABLE === */}
        <SystemPromptsFilterPanel
          darkMode={darkMode}
          allPrompts={allPrompts}
          folders={folders}
          onFilteredChange={setFilteredPrompts}
          page={page}
          setPage={setPage}
          itemsPerPage={ITEMS_PER_PAGE}
        />

        <SystemPromptsTable
          prompts={filteredPrompts}
          darkMode={darkMode}
          question={editingQuestion}
          selectedPromptId={selectedPromptId}
          setSelectedPromptId={setSelectedPromptId}
          itemsPerPage={10}

        />

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4">
          <Button loading={loading} type="submit">
            {editingQuestion ? "Save" : "Add"}
          </Button>
          <CancelButton
            onClick={() => {
              onClose?.();
              if (typeof setEditingQuestion === "function")
                setEditingQuestion(null);
            }}
          />
        </div>
      </form>
    </ModalContainer>,
    document.body
  );
};

export default EditQuestionModal;
