import { useState, useEffect, useMemo, useCallback } from "react";
import { useDarkMode } from "../../../context/DarkModeContext.jsx";
import AppNotification from "../../ui/AppNotification.jsx";
import CancelButton from "../../ui/CancelButton.jsx";
import Button from "../../ui/Button.jsx";
import Pagination from "../../ui/Pagination.jsx";
import api from "../../../services/api.js";
import { apiEndpoints } from "../../../apiEndpoints.js";
import ModalContainer from "../../ui/ModalContainer.jsx";
import FilterPanel from "./QuestionsAndLevelsFilterPanel.jsx";
import QuestionsAndLevelsTable from "./QuestionsAndLevelsTable.jsx";
import { AlertCircle } from "lucide-react";

export default function EditSystemPromptModal({
  isOpen,
  onClose,
  onRefresh,
  editingSystemPrompt,
  setEditingSystemPrompt,
  folderId,
}) {
  const { darkMode } = useDarkMode();
  const [form, setForm] = useState({
    title: "",
    description: "",
    content: "",
    prevalidationContent: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState(null);
  const [allQuestions, setAllQuestions] = useState([]);
  const [levels, setLevels] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [folders, setFolders] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [filter, setFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);

  const ITEMS_PER_PAGE = 10;

  // === FETCH DATA ===
  useEffect(() => {
    if (!isOpen) return;
    setFilter("");
    setSearchTerm("");
    setPage(1);
    (async () => {
      try {
        const [qRes, lRes, fRes] = await Promise.all([
          api.get(apiEndpoints.GET_ALL_SUBJECTIVE_QUESTIONS, { params: { active: true } }),
          api.get(apiEndpoints.GET_ALL_LEVELS, { params: { active: true } }),
          api.get(apiEndpoints.FOLDERS, { params: { active: true } }),
        ]);

        const allFolders = fRes.data || [];
        // Only folders related to questions/levels
        const folderList = allFolders.filter(f =>
          ["subjectivequestion", "level"].includes(f.area)
        );

        // Collect only ACTIVE folder IDs
        const activeFolderIds = folderList
          .filter(f => f.active)
          .map(f => f._id.toString());

        // Filter questions and levels to only include those whose folder is active
        const questions = (qRes.data || []).filter(q =>
          activeFolderIds.includes((q.folder?._id || q.folder || "").toString())
        );
        const levels = (lRes.data || []).filter(l =>
          activeFolderIds.includes((l.folder?._id || l.folder || "").toString()) &&
          l.levelNum !== 0
        );

        // Store results
        setAllQuestions([...questions, ...levels]);
        setLevels(levels);
        setFolders(folderList);
        setCategoryOptions([...new Set(questions.map(q => q.category).filter(Boolean))]);

      } catch (e) {
        console.error("Fetch failed", e);
      }
    })();
  }, [isOpen]);

  // === INIT FORM ===
  useEffect(() => {
    if (!editingSystemPrompt) {
      setForm({ title: "", description: "", content: "", prevalidationContent: "" });
      setSelectedIds([]);
      setError(null);
      return;
    }
    setForm({
      title: editingSystemPrompt.title || "",
      description: editingSystemPrompt.description || "",
      content: editingSystemPrompt.content || "",
      prevalidationContent: editingSystemPrompt.prevalidationContent || "",
    });
    setSelectedIds(
      allQuestions.filter(q => q.systemPrompt === editingSystemPrompt._id).map(q => q._id)
    );
  }, [editingSystemPrompt, allQuestions, isOpen]);

  // === FILTERING ===
  const filtered = useMemo(() => {
    if (!filter) return allQuestions;
    if (filter.startsWith("folder-")) {
      const fid = filter.slice(7);
      return allQuestions.filter(q => (q.folder?._id || q.folder)?.toString() === fid);
    }
    if (filter.startsWith("area-")) {
      const area = filter.slice(5);
      const folderIds = folders.filter(f => f.area === area).map(f => f._id);
      return allQuestions.filter(q => folderIds.includes(q.folder?._id || q.folder));
    }
    return allQuestions.filter(q => q.category === filter);
  }, [filter, allQuestions, folders]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1;
  const pageQs = useMemo(
    () => filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE),
    [filtered, page]
  );

  // === VALIDATION ===
  const contentHasQuestion = useMemo(() => form.content.includes("{question}"), [form.content]);
  const contentHasEvalMetrics = useMemo(() => form.content.includes("{evalmetrics}"), [form.content]);
  const prevalidationHasQuestion = useMemo(() => form.prevalidationContent.includes("{question}"), [form.prevalidationContent]);
  const missingVariables = !contentHasQuestion || !contentHasEvalMetrics;
  const missingprevalidationVariables = !prevalidationHasQuestion;

  // === HANDLERS ===
  const toggleQuestion = useCallback((id, newList = null) => {
    if (newList) {
      setSelectedIds(newList);
    } else {
      setSelectedIds(prev =>
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    }
  }, []);

  const handleSubmit = async e => {
    e.preventDefault();

    if (!contentHasQuestion || !contentHasEvalMetrics) {
      setError("Content must include both {question} and {evalmetrics} variables.");
      return;
    }
    if (!form.prevalidationContent.trim()) {
      setError("Prevalidation Prompt is required.");
      return;
    }

    if (!prevalidationHasQuestion) {
      setError("Prevalidation Prompt must include the {question} variable.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = editingSystemPrompt?._id
        ? form
        : { ...form, folder: folderId || undefined };
      const res = editingSystemPrompt?._id
        ? await api.put(apiEndpoints.SYSTEM_PROMPT(editingSystemPrompt._id), payload)
        : await api.post(apiEndpoints.SYSTEM_PROMPTS, payload);

      const promptId = res.data._id;

      const questions = allQuestions.filter(q => q.question);
      const levels = allQuestions.filter(l => l.levelNum || l.levelName);

      const syncPromptLinks = async (items, key, attachEndpoint) => {
        const prevIds = items.filter(i => i.systemPrompt === editingSystemPrompt?._id).map(i => i._id);
        const selected = selectedIds.filter(id => items.some(i => i._id === id));
        const detached = prevIds.filter(id => !selected.includes(id));

        if (selected.length)
          await api.post(attachEndpoint, { systemPromptId: promptId, [key]: selected });
        if (detached.length)
          await api.post(attachEndpoint, { systemPromptId: null, [key]: detached });
      };

      await Promise.all([
        syncPromptLinks(questions, "questionIds", apiEndpoints.ATTACH_SYSTEM_PROMPT_TO_QUESTIONS),
        syncPromptLinks(levels, "levelIds", apiEndpoints.ATTACH_SYSTEM_PROMPT_TO_LEVELS),
      ]);

      setNotification({
        type: "success",
        message: editingSystemPrompt
          ? "System prompt updated successfully"
          : "System prompt created successfully",
      });

      setTimeout(() => {
        onRefresh?.();
        if (typeof setEditingSystemPrompt === "function") setEditingSystemPrompt(null);
        onClose?.();
      }, 1500);
    } catch (error) {
      console.error("Failed to save system prompt:", error);
      const msg = error.response?.data?.error || error.message || "Failed to save";
      const userMsg = msg.toLowerCase().includes("duplicate")
        ? "A system prompt with this title already exists."
        : msg;
      setError(userMsg);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <ModalContainer
      open={isOpen}
      onClose={() => {
        onClose?.();
        if (typeof setEditingSystemPrompt === "function") setEditingSystemPrompt(null);
      }}
      darkMode={darkMode}
      title={editingSystemPrompt ? "Edit System Prompt" : "Create System Prompt"}
      width="max-sm:w-[100vw] max-w-7xl w-full"
    >
      {notification && (
        <AppNotification
          message={notification.message}
          type={notification.type}
          duration={1400}
          onClose={() => setNotification(null)}
        />
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {["title", "description"].map(f => (
          <div key={f}>
            <label className="block text-sm font-medium mb-1 capitalize">
              {f} {f === "title" && <span className="text-red-500">*</span>}
            </label>
            <input
              name={f}
              value={form[f]}
              required={f === "title"}
              onChange={e => setForm(p => ({ ...p, [f]: e.target.value }))}
              className={`w-full rounded-md border px-3 py-2 ${darkMode
                ? "bg-[#22272e66] text-white border-gray-500"
                : "bg-white text-black border-gray-300"
                }`}
            />
          </div>
        ))}
        <div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Prevalidation System Prompt <span className="text-red-500">*</span>
              <div className="text-xs text-gray-400 mt-1 leading-relaxed">
                This prompt runs before grading to check the learner's answer. Include simple rules, such as verifying whether the answer is empty, irrelevant, or nonsensical.
              </div>
              <div className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                You must use this dynamic variable in the system prompt:
                <div className="mt-0.5">
                  •{" "}
                  <code
                    className={`px-1 rounded ${darkMode
                      ? "bg-gray-800 text-gray-200 border border-gray-700"
                      : "bg-gray-100 text-gray-700"
                      }`}
                  >
                    {'{question}'}
                  </code>{" "}
                  — inserts the current question.
                </div>
              </div>
            </label>

            <textarea
              name="prevalidationContent"
              required
              rows={13}
              placeholder={`Example:
You are checking the learner's answer for the following question:
{question}

Fail if the answer is:
- empty or missing
- irrelevant or off-topic
- nonsensical or incoherent`
              }
              value={form.prevalidationContent}
              onChange={e => setForm(p => ({ ...p, prevalidationContent: e.target.value }))}
              className={`w-full rounded-md border px-3 py-2 min-h-[25vh] custom-scroll ${darkMode
                ? "bg-[#22272e66] text-white border-gray-500"
                : "bg-white text-black border-gray-300"
                }`}
            />
          </div>
          <label className="block text-sm font-medium mb-1 pt-5">
            Grading System Prompt <span className="text-red-500">*</span>
            <div className="text-xs text-gray-400 mt-0.5 leading-relaxed">
              You must use these dynamic variables in the system prompt:
              <div className="mt-0.5">
                •{" "}
                <code
                  className={`px-1 rounded ${darkMode
                    ? "bg-gray-800 text-gray-200 border border-gray-700"
                    : "bg-gray-100 text-gray-700"
                    }`}
                >
                  {'{question}'}
                </code>{" "}
                — inserts the current question.
              </div>

              <div>
                •{" "}
                <code
                  className={`px-1 rounded ${darkMode
                    ? "bg-gray-800 text-gray-200 border border-gray-700"
                    : "bg-gray-100 text-gray-700"
                    }`}
                >
                  {'{evalmetrics}'}
                </code>{" "}
                — inserts the metrics for evaluating the question as defined in the{" "}
                <strong>Evaluation Metrics</strong> section.
              </div>

            </div>
          </label>

          <textarea
            name="content"
            required
            rows={15}
            placeholder={`Example:
Evaluate the learner's response against this question below:
{question}

Criterion are as below:
{evalmetrics}

SCORING RULES:
- Each criterion scores 1 only if all bullet points under it are satisfied; otherwise 0.
- Short answers or missing context should penalize completeness and actionability.`}
            value={form.content}
            onChange={e => setForm(p => ({ ...p, content: e.target.value }))}
            className={`w-full rounded-md border px-3 py-2 custom-scroll ${darkMode
              ? "bg-[#22272e66] text-white border-gray-500"
              : "bg-white text-black border-gray-300"
              }`}
          />

          {missingVariables && (
            <div className="flex items-center text-red-500 text-sm mt-2">
              <AlertCircle size={14} className="mr-1" />
              You must include both {'{question}'} and {'{evalmetrics}'} in your grading system prompt.
            </div>
          )}

          {missingprevalidationVariables && (
            <div className="flex items-center text-red-500 text-sm mt-2">
              <AlertCircle size={14} className="mr-1" />
              You must include {'{question}'} in your prevalidation system prompt.
            </div>
          )}
        </div>

        <FilterPanel
          darkMode={darkMode}
          filter={filter}
          setFilter={setFilter}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          folders={folders}
          setPage={setPage}
        />

        <QuestionsAndLevelsTable
          questions={pageQs}
          darkMode={darkMode}
          selected={selectedIds}
          toggle={toggleQuestion}
          promptId={editingSystemPrompt?._id}
          folders={folders}
        />

        {totalPages > 1 && (
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
        )}

        {error && (
          <div className="flex items-center text-red-500 text-sm mt-3">
            <AlertCircle size={14} className="mr-1" />
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-3 mt-4">
          <Button loading={loading}>Save</Button>
          <CancelButton onClick={onClose} />
        </div>
      </form>
    </ModalContainer >
  );
}
