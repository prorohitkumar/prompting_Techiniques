import { useState, useEffect, useRef } from "react";
import ReactDOM from "react-dom";
import { useDarkMode } from "../../../context/DarkModeContext.jsx";
import AppNotification from "../../ui/AppNotification.jsx";
import api from "../../../services/api.js";
import Button from "../../ui/Button.jsx";
import CancelButton from "../../ui/CancelButton.jsx";
import ModalContainer from "../../ui/ModalContainer.jsx";
import { UploadCloud, AlertCircle, MinusCircle, AlertTriangle } from "lucide-react";
import { apiEndpoints } from "../../../apiEndpoints.js";
import SystemPromptsFilterPanel from "./SystemPromptsFilterPanel.jsx";
import SystemPromptsTable from "./SystemPromptsTable.jsx";

const EditLevelModal = ({
  isOpen,
  onClose,
  onRefresh,
  editingLevel,
  setEditingLevel,
  folderId,
  existingData = [],
}) => {
  const { darkMode } = useDarkMode();
  const [formData, setFormData] = useState({
    levelNum: "",
    levelName: "",
    description: "",
    task: "",
    tag: "",
    imageId: "",
    imagePreview: "",
    imageName: "",
    charIconId: "",
    charIconPreview: "",
    charIconName: "",
  });

  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadingChar, setUploadingChar] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isDraggingChar, setIsDraggingChar] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const charIconInputRef = useRef(null);
  const [duplicateNumError, setDuplicateNumError] = useState("");
  const originalPromptId = editingLevel?.systemPrompt?._id || null;
  const [imageToDelete, setImageToDelete] = useState(null);
  const [charIconToDelete, setCharIconToDelete] = useState(null);

  // System Prompts States
  const [allPrompts, setAllPrompts] = useState([]);
  const [filteredPrompts, setFilteredPrompts] = useState([]);
  const [folders, setFolders] = useState([]);
  const [page, setPage] = useState(1);
  const [selectedPromptId, setSelectedPromptId] = useState(
    editingLevel?.systemPrompt?._id || null
  );
  const ITEMS_PER_PAGE = 10;

  useEffect(() => {
    if (editingLevel) {
      setFormData(prev => ({
        ...prev,
        levelNum: editingLevel.levelNum ?? "",
        levelName: editingLevel.levelName || "",
        description: editingLevel.description || "",
        task: editingLevel.task || "",
        tag: editingLevel.tag || "",
        imageId: editingLevel.image || "",
        imagePreview: prev.imagePreview || "",
        imageName: "",
        charIconId: editingLevel.charIcon || "",
        charIconPreview: prev.charIconPreview || "",
        charIconName: "",
      }));
      setSelectedPromptId(editingLevel?.systemPrompt?._id || null);
    } else {
      setFormData({
        levelNum: "",
        levelName: "",
        description: "",
        task: "",
        tag: "",
        imageId: "",
        imagePreview: "",
        imageName: "",
        charIconId: "",
        charIconPreview: "",
        charIconName: "",
      });
      setSelectedPromptId(null);
    }
  }, [editingLevel, isOpen]);

  useEffect(() => {
    if (!editingLevel) return;

    if (editingLevel.image) {
      setFormData(prev => ({ ...prev, imageId: editingLevel.image }));
      (async () => {
        try {
          const res = await api.get(apiEndpoints.GET_LEVEL_IMAGE(editingLevel.image));
          const { mimeType, data } = res.data;
          setFormData(prev => ({ ...prev, imagePreview: `data:${mimeType};base64,${data}` }));
        } catch (err) { console.error("Failed to load image", err); }
      })();
    }

    if (editingLevel.charIcon) {
      setFormData(prev => ({ ...prev, charIconId: editingLevel.charIcon }));
      (async () => {
        try {
          const res = await api.get(apiEndpoints.GET_LEVEL_IMAGE(editingLevel.charIcon));
          const { mimeType, data } = res.data;
          setFormData(prev => ({ ...prev, charIconPreview: `data:${mimeType};base64,${data}` }));
        } catch (err) { console.error("Failed to load character icon", err); }
      })();
    }
  }, [editingLevel]);

  // Fetch Prompts and Folders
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

  useEffect(() => {
    if (!isOpen || editingLevel || !existingData) return;

    const maxNum =
      existingData.length > 0
        ? Math.max(...existingData.map((l) => l.levelNum || 0))
        : 0;

    setFormData((prev) => ({ ...prev, levelNum: maxNum + 1 }));
  }, [isOpen, editingLevel, existingData]);

  // Input Change
  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  // Image Upload
  const handleImageSelect = (file) => {
    if (!file) return;
    const reader = new FileReader();
    setUploading(true);
    reader.onloadend = () => {
      setFormData((prev) => (
        {
          ...prev,
          imagePreview: reader.result,
          imageId: "",
          imageName: file.name,
        }));

      setUploading(false);
    };
    reader.onerror = () => {
      setUploading(false);
      setNotification({ message: "Failed to read image", type: "error" });
    };
    reader.readAsDataURL(file);
  };

  const handleCharIconSelect = (file) => {
    if (!file) return;
    const reader = new FileReader();
    setUploadingChar(true);
    reader.onloadend = () => {
      setFormData((prev) => (
        {
          ...prev,
          charIconPreview: reader.result,
          charIconId: "",
          charIconName: file.name,
        }));

      setUploadingChar(false);
    };
    reader.onerror = () => {
      setUploadingChar(false);
      setNotification({ message: "Failed to read icon", type: "error" });
    };
    reader.readAsDataURL(file);
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();

    const levelNumVal = Number(formData.levelNum);
    const descStr = String(formData.description ?? "");
    const isLevelZero = levelNumVal === 0;

    if (isNaN(levelNumVal) || !formData.levelName.trim() || !descStr.trim() || (!isLevelZero && !formData.task.trim()) || (!formData.imageId && !formData.imagePreview)) {
      setNotification({
        message: "Please fill in all required fields and upload an image",
        type: "error",
      });
      return;
    }

    setLoading(true);
    try {
      // Deletions
      if (imageToDelete) {
        try { await api.delete(apiEndpoints.DELETE_LEVEL_IMAGE(imageToDelete), { params: { levelId: editingLevel?._id } }); } catch (err) { }
      }
      if (charIconToDelete) {
        try { await api.delete(apiEndpoints.DELETE_LEVEL_IMAGE(charIconToDelete), { params: { levelId: editingLevel?._id } }); } catch (err) { }
      }

      const payload = {
        levelNum: levelNumVal,
        levelName: formData.levelName?.trim() || "",
        description: descStr.trim(),
        task: isLevelZero ? "Intro Section" : (formData.task?.trim() || ""),
        tag: formData.tag?.trim() || "",
        image: formData.imagePreview?.startsWith("data:") ? formData.imagePreview : formData.imageId,
        imageName: formData.imageName,
        charIcon: formData.charIconPreview?.startsWith("data:") ? formData.charIconPreview : formData.charIconId,
        charIconName: formData.charIconName,
        folder: folderId?._id || folderId,
      };

      let levelId = editingLevel?._id;
      const isEdit = Boolean(levelId);

      if (isEdit) {
        await api.put(apiEndpoints.LEVEL(levelId), payload);
      } else {
        const res = await api.post(apiEndpoints.ADD_LEVEL, payload);
        levelId = res.data?._id;
      }

      // Attach selected system prompt
      try {
        const finalPromptId =
          selectedPromptId !== null && selectedPromptId !== undefined
            ? selectedPromptId
            : originalPromptId;

        // Only call API if prompt link changed
        if (finalPromptId !== originalPromptId) {
          await api.post(apiEndpoints.ATTACH_SYSTEM_PROMPT_TO_LEVELS, {
            systemPromptId: finalPromptId,
            levelIds: [levelId],
          });
        }
      } catch (error) {
        console.error("Failed to attach system prompt:", error);
        setNotification({
          message: "Level saved, but failed to link system prompt.",
          type: "error",
        });
      }

      setNotification({
        message: `Level ${isEdit ? "updated" : "added"} successfully!`,
        type: "success",
      });

      setImageToDelete(null); // reset deletion state

      setTimeout(() => {
        onRefresh?.();
        if (typeof setEditingLevel === "function") setEditingLevel(null);
        onClose?.();
      }, 1200);
    } catch (error) {
      console.error("❌ Submit failed:", error);
      let msg =
        error.response?.data?.error || error.message || "Failed to save level";
      if (msg.toLowerCase().includes("duplicate") && msg.toLowerCase().includes("number")) {
        msg = "A level with this number already exists.";
      }
      setError(msg);
      setNotification({ message: msg, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  // Render
  return ReactDOM.createPortal(
    <ModalContainer
      open={isOpen}
      onClose={() => {
        onClose?.();
        if (typeof setEditingLevel === "function") setEditingLevel(null);
      }}
      darkMode={darkMode}
      title={editingLevel ? "Edit Level" : "Add Level"}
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

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Header / Name */}
        <div className="flex flex-col gap-1">
          <div className="flex flex-col items-start gap-2">
            <label className="block font-medium text-sm">
              {Number(formData.levelNum) === 0 ? "Game Title" : "Level Name"} <span className="text-red-500">*</span>
            </label>
            <input
              name="levelName"
              type="text"
              value={formData.levelName}
              onChange={handleChange}
              placeholder={Number(formData.levelNum) === 0 ? "Enter game title" : "Enter level name"}
              required
              className={`w-full p-3 rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${darkMode
                ? "border-white/10 bg-[#22272e66] text-gray-100 placeholder-gray-400"
                : "border-gray-300 bg-white text-gray-900 placeholder-gray-400"
                }`}
            />
          </div>
        </div>

        {/* Description / Subtitle */}
        <div>
          <label className="block font-medium text-sm mb-1">
            {Number(formData.levelNum) === 0 ? "Game Subtitle" : "Description"} <span className="text-red-500">*</span>
          </label>
          <textarea
            name="description"
            rows={Number(formData.levelNum) === 0 ? 4 : 8}
            value={formData.description}
            onChange={handleChange}
            placeholder={Number(formData.levelNum) === 0 ? "Provide a catchphrase or intro subtitle for the game..." : "Describe this level..."}
            required
            className={`w-full p-3 custom-scroll rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${darkMode
              ? "border-white/10 bg-[#22272e66] text-gray-100 placeholder-gray-400"
              : "border-gray-300 bg-white text-gray-900 placeholder-gray-400"
              }`}
          />
        </div>

        {/* Task (Hidden for Level 0) */}
        {Number(formData.levelNum) !== 0 && (
          <div>
            <label className="block font-medium text-sm mb-1">
              Task <span className="text-red-500">*</span> <span className="text-gray-400 text-xs">(Task for learner to accomplish)</span>
            </label>
            <textarea
              name="task"
              rows={3}
              value={formData.task}
              onChange={handleChange}
              placeholder="Define the task that the learner must accomplish for this level..."
              required
              className={`w-full p-3 custom-scroll rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[72px] ${darkMode
                ? "border-white/10 bg-[#22272e66] text-gray-100 placeholder-gray-400"
                : "border-gray-300 bg-white text-gray-900 placeholder-gray-400"
                }`}
            />
          </div>
        )}

        {/* Tag / CTA Label */}
        <div>
          <label className="block font-medium text-sm mb-1">
            {Number(formData.levelNum) === 0 ? "CTA Label" : "Tag"} <span className="text-gray-400 text-xs">{Number(formData.levelNum) === 0 ? "(e.g. 'Initialize System' or 'Start Journey, etc.')" : "(Fun tags to add to the feel of it being a game)"}</span>
          </label>
          <input
            name="tag"
            type="text"
            value={formData.tag}
            onChange={handleChange}
            placeholder={Number(formData.levelNum) === 0 ? "Enter button label" : "Enter a tag"}
            className={`w-full p-3 rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${darkMode
              ? "border-white/10 bg-[#22272e66] text-gray-100 placeholder-gray-400"
              : "border-gray-300 bg-white text-gray-900 placeholder-gray-400"
              }`}
          />
        </div>

        {/* Image Upload / Map BG */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Main Context Image / Map BG */}
          <div>
            <label className="block font-medium text-sm mb-1">
              {Number(formData.levelNum) === 0 ? "Map Background" : "Level Context Image"} <span className="text-red-500">*</span>
            </label>
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleImageSelect(e.dataTransfer.files[0]); }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-200 ${isDragging
                ? darkMode ? "border-indigo-500 bg-[#2a2f3a]" : "border-indigo-500 bg-gray-50"
                : darkMode ? "border-gray-600 hover:border-indigo-400 hover:bg-[#2a2f3a]" : "border-gray-300 hover:border-indigo-500 hover:bg-gray-50"
                }`}
            >
              <UploadCloud size={28} className={`mx-auto mb-2 ${darkMode ? "text-gray-300" : "text-gray-500"}`} />
              <p className="text-sm">
                {isDragging ? <span className="text-indigo-500 font-semibold">Drop it here!</span> : <>Drag & drop here or <span className="text-indigo-500 underline">browse</span></>}
              </p>
              {uploading && <p className="mt-2 text-xs text-gray-400">Processing...</p>}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={(e) => handleImageSelect(e.target.files[0])} className="hidden" />

            {(formData.imagePreview || formData.imageId) && (
              <div className="mt-3 flex flex-col gap-2">
                <div className="relative group">
                  <img src={formData.imagePreview} alt="Preview" className="rounded-md border border-slate-700 w-full h-32 object-cover" />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setImageToDelete(formData.imageId);

                      setFormData(prev => ({
                        ...prev,
                        imageId: "",
                        imagePreview: ""
                      }));
                    }}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-full shadow transition-all duration-200 opacity-90 hover:opacity-100 border border-transparent w-auto ${darkMode
                      ? "bg-red-600 hover:bg-red-700 text-white"
                      : "bg-red-200 hover:bg-red-300 text-red-700"
                      }`}
                  >
                    <MinusCircle
                      size={16}
                      className={darkMode ? "text-white" : "text-red-700"}
                    />
                    <span className="font-semibold text-[10px] uppercase tracking-wider cursor-pointer">Remove</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block font-medium text-sm mb-1">
              Character Icon <span className="text-gray-400 text-xs">(Map Avatar)</span>
            </label>
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDraggingChar(true); }}
              onDragLeave={() => setIsDraggingChar(false)}
              onDrop={(e) => { e.preventDefault(); setIsDraggingChar(false); handleCharIconSelect(e.dataTransfer.files[0]); }}
              onClick={() => charIconInputRef.current?.click()}
              className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-200 ${isDraggingChar
                ? darkMode ? "border-indigo-500 bg-[#2a2f3a]" : "border-indigo-500 bg-gray-50"
                : darkMode ? "border-gray-600 hover:border-indigo-400 hover:bg-[#2a2f3a]" : "border-gray-300 hover:border-indigo-500 hover:bg-gray-50"
                }`}
            >
              <UploadCloud size={28} className={`mx-auto mb-2 ${darkMode ? "text-gray-300" : "text-gray-500"}`} />
              <p className="text-sm">
                {isDraggingChar ? <span className="text-indigo-500 font-semibold">Drop it here!</span> : <>Drag & drop here or <span className="text-indigo-500 underline">browse</span></>}
              </p>
              {uploadingChar && <p className="mt-2 text-xs text-gray-400">Processing...</p>}
            </div>
            <input ref={charIconInputRef} type="file" accept="image/*" onChange={(e) => handleCharIconSelect(e.target.files[0])} className="hidden" />

            {(formData.charIconPreview || formData.charIconId) && (
              <div className="mt-3 flex flex-col gap-2">
                <div className="w-16 h-16 rounded-full border border-slate-700 bg-gray-900 mx-auto flex items-center justify-center overflow-hidden">
                  <img src={formData.charIconPreview} alt="Char" className="w-12 h-12 object-contain" />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => { setCharIconToDelete(formData.charIconId); setFormData(p => ({ ...p, charIconId: "", charIconPreview: "" })); }}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full shadow transition-all duration-200 opacity-90 hover:opacity-100 border border-transparent w-auto ${darkMode
                      ? "bg-red-600 hover:bg-red-700 text-white"
                      : "bg-red-200 hover:bg-red-300 text-red-700"
                      }`}
                  >
                    <MinusCircle
                      size={14}
                      className={darkMode ? "text-white" : "text-red-700"}
                    />
                    <span className="font-semibold text-[9px] uppercase tracking-wider cursor-pointer">Remove</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* === SYSTEM PROMPTS FILTER & TABLE === */}
        {Number(formData.levelNum) !== 0 && (
          <>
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
              question={editingLevel}
              selectedPromptId={selectedPromptId}
              setSelectedPromptId={setSelectedPromptId}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          </>
        )}

        {error && (
          <div className="flex items-center text-red-500 text-sm mt-3">
            <AlertCircle size={14} className="mr-1" />
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4">
          <Button loading={loading}>{editingLevel ? "Save" : "Add"}</Button>
          <CancelButton
            onClick={() => {
              onClose?.();
              if (typeof setEditingLevel === "function") setEditingLevel(null);
            }}
          />
        </div>
      </form>
    </ModalContainer>,
    document.body
  );
};

export default EditLevelModal;
