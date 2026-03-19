import { useState, useEffect } from "react";
import ConfirmModal from "../../ui/ConfirmModal.jsx";
import ItemCard from "./folder/ItemCard.jsx";
import EditMCQModal from "./EditMCQModal.jsx";
import EditQuestionModal from "./EditQuestionModal.jsx";
import EditLevelModal from "./EditLevelModal.jsx";
import EditSystemPromptModal from "./EditSystemPromptModal.jsx";
import FoldersManager from "./folder/FoldersManager.jsx";
import { Info, Edit, Trash2, Upload } from "lucide-react"
import AppNotification from "../../ui/AppNotification.jsx"
import StatusCheckbox from "../../ui/StatusCheckbox.jsx";
import BulkUploadMCQModal from "./BulkUploadMCQModal.jsx";
import ReorderModal from "./ReorderModal.jsx";
import Button from "../../ui/Button.jsx";
import { apiEndpoints } from "../../../apiEndpoints.js";
import api from "../../../services/api.js";

const ENTITY_CONFIG = {
  prompt: {
    title: "System Prompts Folder",
    emptyText: "No system prompts found. Create one to add content!",
    addText: "+ Create System Prompt",
    fetchEndpoint: (folder) => {
      const id = folder?._id || folder;
      return folder?.isMaster ? apiEndpoints.SYSTEM_PROMPTS : `${apiEndpoints.SYSTEM_PROMPTS}?folder=${id}`;
    },
    editEndpoint: (id) => apiEndpoints.SYSTEM_PROMPT(id),
    deleteEndpoint: (id) => apiEndpoints.SYSTEM_PROMPT(id),
    getTitle: (item) => item.title || "Untitled Prompt",
    getContent: (item) => item.content || item.description || "",
    EditModal: EditSystemPromptModal,
  },
  mcq: {
    title: "MCQ Section",
    emptyText: "No MCQs found. Create one to add content!",
    addText: "+ Add MCQ",
    fetchEndpoint: (folder) => {
      const id = folder?._id || folder;
      const query = folder?.isMaster ? "showAnswers=true" : `folder=${id}&showAnswers=true`;
      return `${apiEndpoints.GET_ALL_MCQ_QUESTIONS}?${query}`;
    },
    editEndpoint: (id) => apiEndpoints.MCQ_QUESTION(id),
    deleteEndpoint: (id) => apiEndpoints.MCQ_QUESTION(id),
    getTitle: (item) => `Question ${item.questionNum}`,
    getContent: (item) => item.question || "",
    EditModal: EditMCQModal,
    reorderEndpoint: apiEndpoints.REORDER_MCQ,
  },
  subjectivequestion: {
    title: "Subjective Questions Section",
    emptyText: "No Questions found. Create one to add content!",
    addText: "+ Add Question",
    fetchEndpoint: (folder) => {
      const id = folder?._id || folder;
      return folder?.isMaster ? apiEndpoints.GET_ALL_SUBJECTIVE_QUESTIONS : `${apiEndpoints.GET_ALL_SUBJECTIVE_QUESTIONS}?folder=${id}`;
    },
    editEndpoint: (id) => apiEndpoints.SUBJECTIVE_QUESTION(id),
    deleteEndpoint: (id) => apiEndpoints.SUBJECTIVE_QUESTION(id),
    getTitle: (item) => `Question ${item.questionNum}`,
    getContent: (item) => item.question || "",
    EditModal: EditQuestionModal,
    reorderEndpoint: apiEndpoints.REORDER_SUBJECTIVE,
  },
  level: {
    title: "Game Section",
    emptyText: "No Levels found. Create one to add content!",
    addText: "+ Add Level",
    fetchEndpoint: (folder) => {
      const id = folder?._id || folder;
      return `${apiEndpoints.GET_ALL_LEVELS}?folder=${id}`;
    },
    editEndpoint: (id) => apiEndpoints.LEVEL(id),
    deleteEndpoint: (id) => apiEndpoints.LEVEL(id),
    getTitle: (item) => item.levelName,
    getContent: (item) => item.description || "",
    EditModal: EditLevelModal,
    reorderEndpoint: apiEndpoints.REORDER_LEVEL,
  },
};

function SectionManagement({ darkMode, themeColors }) {
  const [entities, setEntities] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [editModal, setEditModal] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isBulkAssigning, setIsBulkAssigning] = useState(false);
  const [notification, setNotification] = useState(null);
  const [diagnosticMetrics, setDiagnosticMetrics] = useState([]);
  const [pendingTargetFolder, setPendingTargetFolder] = useState("");
  const [bulkUploadModal, setBulkUploadModal] = useState({ open: false, folderId: null });
  const [reorderModal, setReorderModal] = useState({ open: false, type: null, folder: null });

  useEffect(() => {
    const fetchDM = async () => {
      try {
        const res = await api.get(apiEndpoints.GET_DIAGNOSTIC_METRICS);
        setDiagnosticMetrics(res.data || []);
      } catch (err) {
        console.error("Failed to fetch diagnostic metrics in SectionManagement:", err);
      }
    };
    fetchDM();
  }, []);

  const fetchEntities = async (type, folder) => {
    const folderId = folder?._id || folder;
    const config = ENTITY_CONFIG[type];
    if (!config) return;
    try {
      const res = await api.get(config.fetchEndpoint(folder));
      setEntities((prev) => ({
        ...prev,
        [type]: { ...(prev[type] || {}), [folderId]: res.data || [] },
      }));
    } catch (error) {
      console.error(`❌ Failed to fetch ${type} for folder ${folderId}:`, error);
      setNotification({ message: `Failed to load ${type} items`, type: "error" });
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    const { type, item, currentFolder } = confirmDelete;
    const config = ENTITY_CONFIG[type];
    try {
      await api.delete(config.deleteEndpoint(item._id));
      setNotification({ message: `${type.charAt(0).toUpperCase() + type.slice(1)} deleted`, type: "success" });

      const itemFolderNameOrId = item.folder || item.folder?._id;
      const currentId = currentFolder?._id || currentFolder;
      const itemId = item.folder?._id || item.folder;

      // Refresh the item's own folder.
      // If it's the folder we are currently viewing, pass the object to preserve 'isMaster' flag.
      await fetchEntities(type, itemId === currentId ? currentFolder : itemFolderNameOrId);

      // If we are viewing a different folder (e.g. Master Repo), refresh it too
      if (currentId && currentId !== itemId) {
        await fetchEntities(type, currentFolder);
      }
    } catch (error) {
      console.error("❌ Error deleting item:", error);
      setNotification({ message: `Failed to delete ${type}`, type: "error" });
    } finally {
      setConfirmDelete(null);
    }
  };

  const handleToggleActive = async (type, item, currentFolder) => {
    const config = ENTITY_CONFIG[type];
    const newActive = !item.active;
    try {
      await api.put(config.editEndpoint(item._id), { active: newActive });
      
      const itemFolderId = item.folder?._id || item.folder;
      const currentId = currentFolder?._id || currentFolder;

      // Refresh the item's own folder. 
      // If it's the folder we are currently viewing, pass the object to preserve 'isMaster' flag.
      await fetchEntities(type, itemFolderId === currentId ? currentFolder : itemFolderId);

      // If we are viewing a different folder (e.g. Master Repo), refresh it too
      if (currentId && currentId !== itemFolderId) {
        await fetchEntities(type, currentFolder);
      }
      setNotification({ message: `${type.charAt(0).toUpperCase() + type.slice(1)} status updated`, type: "success" });
    } catch (err) {
      console.error("Toggle update failed:", err);
      setNotification({ message: `Failed to update ${type} status`, type: "error" });
    }
  };

  const handleBulkAssign = async (type, targetFolderId, currentFolder) => {
    if (!selectedIds.length || !targetFolderId) return;
    const config = ENTITY_CONFIG[type];
    setIsBulkAssigning(true);
    try {
      let idsToMove = selectedIds;
      let alreadyThereCount = 0;

      if (type === "mcq") {
        const currentItems = entities[type]?.[currentFolder?._id || currentFolder] || [];
        const validIds = [];
        for (const id of selectedIds) {
          const item = currentItems.find(i => i._id === id);
          if (item && (item.folder?._id || item.folder) === targetFolderId) {
            alreadyThereCount++;
          } else {
            validIds.push(id);
          }
        }
        idsToMove = validIds;

        if (idsToMove.length === 0) {
          if (selectedIds.length === 1) {
            setNotification({ message: "This MCQ is already in the selected category.", type: "error" });
          } else {
            setNotification({ message: "All selected MCQs are already in the target category.", type: "info" });
          }
          setIsBulkAssigning(false);
          setSelectedIds([]);
          setPendingTargetFolder("");
          return;
        }
      }

      let updatePayloads = idsToMove.map(id => ({ id, folder: targetFolderId }));

      if (type === "mcq") {
        let itemsInTarget = entities[type]?.[targetFolderId];
        if (!itemsInTarget) {
          const res = await api.get(config.fetchEndpoint(targetFolderId));
          itemsInTarget = res.data || [];
        }

        const maxNum = itemsInTarget.length > 0
          ? Math.max(...itemsInTarget.map(q => q.questionNum || 0))
          : 0;

        updatePayloads = idsToMove.map((id, index) => ({
          id,
          folder: targetFolderId,
          questionNum: maxNum + index + 1
        }));
      }

      await Promise.all(
        updatePayloads.map((p) =>
          api.put(config.editEndpoint(p.id), p)
        )
      );

      let successMsg = `Successfully moved ${idsToMove.length} items`;
      if (alreadyThereCount > 0) {
        successMsg += ` (${alreadyThereCount} were already in the category)`;
      }
      setNotification({
        message: successMsg,
        type: "success",
      });
      setSelectedIds([]);
      setPendingTargetFolder("");
      // Refresh both current folder and target folder
      await fetchEntities(type, currentFolder);
      if (targetFolderId !== (currentFolder?._id || currentFolder)) {
        await fetchEntities(type, targetFolderId);
      }
    } catch (err) {
      console.error("Bulk assign failed:", err);
      setNotification({ message: "Failed to move some items", type: "error" });
    } finally {
      setIsBulkAssigning(false);
    }
  };

  const renderGrid = (type, items, folderActive, currentFolder, allFolders = [], filter = "all", viewMode, filterBloomsLevel = "all") => {
    const config = ENTITY_CONFIG[type];
    if (!items?.length)
      return <div className="text-gray-400 text-sm">No items found.</div>;

    let displayItems = items;
    if (currentFolder?.isMaster && filter && filter !== "all") {
      if (filter === "unassigned") {
        const masterId = currentFolder?._id || currentFolder;
        displayItems = displayItems.filter(item => (item.folder?._id || item.folder) === masterId);
      } else {
        displayItems = displayItems.filter(item => (item.folder?._id || item.folder) === filter);
      }
    }
    if (currentFolder?.isMaster && type === "mcq" && filterBloomsLevel && filterBloomsLevel !== "all") {
      displayItems = displayItems.filter(item => item.bloomsLevel === filterBloomsLevel);
    }

    if (displayItems.length === 0 && (filter !== "all" || filterBloomsLevel !== "all")) {
      return (
        <div className={`p-10 text-center rounded-lg border border-dashed ${darkMode ? "border-gray-700 text-gray-400" : "border-gray-300 text-gray-500"}`}>
          <p className="text-sm italic">No items found matching the selected filters.</p>
          <button
            onClick={() => {
              // This is a bit tricky as setting parents state from here is hard without callbacks
              // But for now a simple message is good
            }}
            className="mt-2 text-xs font-semibold text-amber-500"
          >
            Try adjusting your filters
          </button>
        </div>
      );
    }

    if (!displayItems.length)
      return <div className="text-gray-400 text-sm">No items found.</div>;

    let sortedItems = [...displayItems];
    if (type === "level") {
      sortedItems.sort(
        (a, b) => (a.levelNum ?? 0) - (b.levelNum ?? 0)
      );
    }
    if (type === "subjectivequestion") {
      sortedItems.sort(
        (a, b) => (a.questionNum ?? 0) - (b.questionNum ?? 0)
      );
    }

    const toggleSelectAll = () => {
      if (selectedIds.length === displayItems.length) {
        setSelectedIds([]);
      } else {
        setSelectedIds(displayItems.map(item => item._id));
      }
    };

    const toggleSelectItem = (e, id) => {
      e.stopPropagation();
      setSelectedIds(prev =>
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    };

    const BulkActionBar = () => {
      if (type !== "mcq" || !currentFolder?.isMaster || selectedIds.length === 0) return null;

      const otherFolders = allFolders.filter(
        f => f.active && !f.isMaster && f._id !== (currentFolder?._id || currentFolder)
      );

      return (
        <div
          className={`mb-4 px-4 py-2.5 rounded-lg border flex items-center gap-4
      ${darkMode
              ? "bg-gray-900 border-gray-700"
              : "bg-white border-gray-200"
            }`}
        >
          {/* Selection count */}
          <span
            className={`text-sm font-semibold px-2 py-1 rounded-md
        ${darkMode ? "bg-amber-900/40 text-amber-400" : "bg-amber-100 text-amber-800"}
      `}
          >
            {selectedIds.length} selected
          </span>

          {/* Divider */}
          <div className={`h-5 w-px ${darkMode ? "bg-gray-700" : "bg-gray-200"}`} />

          {/* Select All */}
          <button
            onClick={toggleSelectAll}
            className={`text-sm px-2 py-1 rounded cursor-pointer
        ${darkMode
                ? "text-gray-300 hover:bg-gray-800"
                : "text-gray-700 hover:bg-gray-100"
              }`}
          >
            {selectedIds.length === displayItems.length ? "Deselect All" : "Select All"}
          </button>

          {/* Clear */}
          <button
            onClick={() => setSelectedIds([])}
            className={`flex items-center gap-1 text-sm px-2 py-1 rounded cursor-pointer
  ${darkMode
                ? "text-gray-400 hover:bg-gray-800 hover:text-gray-400 text-gray-400"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-600 text-gray-600"
              }`}
          >
            <span>Clear</span>
          </button>

          {/* Spacer pushes dropdown right */}
          <div className="flex-1" />

          {/* Move section */}
          <div className="flex items-center gap-2">
            <select
              onChange={(e) => setPendingTargetFolder(e.target.value)}
              disabled={isBulkAssigning}
              value={pendingTargetFolder}
              className={`text-sm rounded-md border p-1.5 w-auto max-w-xs focus:outline-none focus:ring-1 ${darkMode
                ? "bg-gray-800 border-gray-700 text-gray-200 focus:ring-amber-500"
                : "bg-white border-gray-300 text-gray-700 focus:ring-amber-500"
                }`}
            >
              <option value="" disabled>
                Select Category
              </option>

              {currentFolder?.isMaster && (
                <option value={currentFolder._id} className={`${darkMode ? "text-gray-400" : "text-gray-600"} font-medium italic`}>
                  Unassign
                </option>
              )}

              {otherFolders.map(f => (
                <option key={f._id} value={f._id}>
                  {f.name}
                </option>
              ))}
            </select>

            <button
              onClick={() => handleBulkAssign(type, pendingTargetFolder, currentFolder)}
              disabled={isBulkAssigning || !pendingTargetFolder}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${isBulkAssigning || !pendingTargetFolder
                ? "bg-gray-500/20 text-gray-500 cursor-not-allowed"
                : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm cursor-pointer"
                }`}
            >
              {isBulkAssigning ? "Moving..." : "Move Items"}
            </button>
          </div>
        </div>
      );
    };

    if (viewMode === "list") {
      return (
        <div className="relative">
          <BulkActionBar />
          <div className={`overflow-x-auto rounded-lg border ${darkMode ? "border-gray-700" : "border-gray-200"}`}>
            <table className="w-full text-left border-collapse">
              <thead className={`${darkMode ? "bg-gray-800/50 text-gray-300" : "bg-gray-50 text-gray-600"} text-xs uppercase font-semibold`}>
                <tr>
                  {type === "mcq" && currentFolder?.isMaster && (
                    <th className="px-4 py-3 w-10">
                      <StatusCheckbox
                        checked={selectedIds.length === displayItems.length && displayItems.length > 0}
                        onChange={toggleSelectAll}
                        darkMode={darkMode}
                      />
                    </th>
                  )}
                  {type !== 'prompt' && <th className="px-4 py-3">Status</th>}
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Content</th>
                  {type === "mcq" && <th className="px-4 py-3">Dimension</th>}
                  {type === "mcq" && <th className="px-4 py-3">Sub-dimension</th>}
                  {currentFolder?.isMaster && type === "mcq" && <th className="px-4 py-3">Bloom Level</th>}
                  {currentFolder?.isMaster && type === "mcq" && <th className="px-4 py-3">Category Assigned</th>}
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={`text-sm ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                {sortedItems.map((item, index) => {
                  const folderOfItem = allFolders.find(f => f._id === (item.folder?._id || item.folder));
                  const isSelected = selectedIds.includes(item._id);
                  return (
                    <tr
                      key={item._id}
                      onClick={() => setEditModal({ type, item, folderId: currentFolder })}
                      className={`border-t cursor-pointer ${isSelected
                        ? darkMode ? "bg-amber-900/20 border-gray-600 " : "bg-amber-200 border-gray-300 "
                        : darkMode ? "border-gray-600 hover:bg-gray-800/60" : "border-gray-300 hover:bg-blue-100"
                        }`}
                    >
                      {type === "mcq" && currentFolder?.isMaster && (
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <StatusCheckbox
                            checked={isSelected}
                            onChange={(e) => toggleSelectItem(e, item._id)}
                            darkMode={darkMode}
                          />
                        </td>
                      )}
                      {type !== 'prompt' && (
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!folderActive) return;
                                handleToggleActive(type, item, currentFolder);
                              }}
                              disabled={!folderActive}
                              className={`relative inline-flex items-center h-4 w-9 rounded-full focus:outline-none
                                ${item.active
                                  ? darkMode ? "bg-green-600" : "bg-green-500"
                                  : darkMode ? "bg-gray-700" : "bg-gray-300"
                                }
                                ${!folderActive ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                            >
                              <span
                                className={`inline-block w-3 h-3 transform rounded-full bg-white shadow-sm
                                  ${item.active ? "translate-x-5" : "translate-x-1"}`}
                              />
                            </button>
                            <span className={`text-[10px] font-semibold uppercase tracking-wider ${item.active
                              ? darkMode ? "text-green-400" : "text-green-600"
                              : darkMode ? "text-gray-500" : "text-gray-400"}`}>
                              {item.active ? "Active" : "Inactive"}
                            </span>
                          </div>
                        </td>
                      )}
                      <td className="px-4 py-3 font-medium truncate max-w-[200px]">
                        <div className="flex items-center gap-2 truncate">
                          {type === "mcq" ? `Question ${index + 1}` : config.getTitle(item)}
                          {type === "level" && item.levelNum === 0 && (
                            <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider shrink-0 ${darkMode
                              ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30"
                              : "bg-indigo-100 text-indigo-700 border border-indigo-200"
                              }`}>
                              Intro
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 truncate max-w-[300px] opacity-80">{config.getContent(item)}</td>
                      {type === "mcq" && (
                        <td className="px-4 py-3 text-xs">
                          {(() => {
                            const dmId = item.diagnosticMetric?._id || item.diagnosticMetric;
                            const dm = diagnosticMetrics.find(m => m._id === dmId);
                            return dm ? (
                              <span className={`px-2 py-0.5 rounded-md font-medium ${darkMode ? "bg-indigo-900/40 text-indigo-400" : "bg-indigo-100 text-indigo-700"}`}>
                                {dm.dimensions}
                              </span>
                            ) : <span className="text-gray-500 italic">N/A</span>;
                          })()}
                        </td>
                      )}
                      {type === "mcq" && (
                        <td className="px-4 py-3 text-xs">
                          {(() => {
                            const dmId = item.diagnosticMetric?._id || item.diagnosticMetric;
                            const dm = diagnosticMetrics.find(m => m._id === dmId);
                            return dm ? (
                              <span className={`px-2 py-0.5 rounded-md font-medium ${darkMode ? "bg-cyan-900/40 text-cyan-400" : "bg-cyan-100 text-cyan-700"}`}>
                                {dm.name}
                              </span>
                            ) : <span className="text-gray-500 italic">N/A</span>;
                          })()}
                        </td>
                      )}
                      {currentFolder?.isMaster && type === "mcq" && (
                        <td className="px-4 py-3 text-[11px] capitalize">
                          {item.bloomsLevel || "N/A"}
                        </td>
                      )}
                      {currentFolder?.isMaster && type === "mcq" && (
                        <td className="px-4 py-3">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${darkMode
                            ? "bg-amber-900/30 border-amber-700/50 text-amber-400"
                            : "bg-amber-200 border-amber-200 text-amber-800 font-medium"
                            }`}>
                            {(folderOfItem && !folderOfItem.isMaster) ? folderOfItem.name : <span className="italic opacity-60">Unassigned</span>}
                          </span>
                        </td>
                      )}
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end items-center gap-2">
                          <button
                            onClick={(e) => { e.stopPropagation(); setEditModal({ type, item, folderId: currentFolder }); }}
                            className={`p-1.5 rounded-md  cursor-pointer ${darkMode ? "text-blue-400 hover:bg-blue-900/40" : "text-blue-600 hover:bg-blue-100"}`}
                          >
                            <Edit size={16} />
                          </button>
                          {type === "level" && item.levelNum === 0 ? null : (
                            <button
                              onClick={(e) => { e.stopPropagation(); setConfirmDelete({ type, item, currentFolder }); }}
                              className="p-1.5 rounded-md cursor-pointer text-red-400 hover:bg-red-900/40"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    return (
      <div className="relative">
        <BulkActionBar />
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 3xl:grid-cols-5">
          {sortedItems.map((item, index) => (
            <ItemCard
              key={item._id}
              id={item._id}
              isSelected={selectedIds.includes(item._id)}
              onToggleSelect={(e) => toggleSelectItem(e, item._id)}
              active={item.active}
              folderActive={folderActive}
              area={type}
              title={type === "mcq" ? `Question ${index + 1}` : config.getTitle(item)}
              content={config.getContent(item)}
              onEdit={() => {
                setEditModal({ type, item, folderId: currentFolder });
              }}
              onToggleActive={item.levelNum === 0 ? null : () => handleToggleActive(type, item, currentFolder)}
              onDelete={item.levelNum === 0 ? null : () => {
                setConfirmDelete({ type, item, currentFolder });
              }}
              folderName={(() => {
                if (!(currentFolder?.isMaster && type === "mcq")) return null;
                const f = allFolders.find(f => f._id === (item.folder?._id || item.folder));
                return (f && !f.isMaster) ? f.name : "Unassigned";
              })()}
              isMaster={currentFolder?.isMaster}
              darkMode={darkMode}
              levelNum={item.levelNum}
            />
          ))}
        </div>
      </div>
    );
  };

  const addItem = (type, folder, filter) => {
    const isMaster = folder?.isMaster || folder === "master";
    const targetFolderId = (isMaster && filter && filter !== "all" && filter !== "unassigned")
      ? filter
      : (folder?._id || folder);

    setEditModal({
      type: type,
      item: null,
      folderId: targetFolderId,
      // Track original folder to ensure we refresh the right list (e.g. Master)
      contextFolder: folder
    });
  };

  return (
    <div
      className={`${themeColors.tableBg[darkMode ? "dark" : "light"]} rounded-md shadow-xl sm:p-6 flex flex-col gap-8`}
    >
      {notification && (
        <AppNotification
          message={notification.message}
          type={notification.type}
          duration={1800}
          onClose={() => setNotification(null)}
        />
      )}

      <div
        className={`${darkMode
          ? "bg-gray-900 text-gray-200 border-gray-700"
          : "bg-gray-100/60 text-gray-700 border-gray-200"
          } p-4 rounded-md border text-sm leading-relaxed flex items-start gap-2 shadow-sm`}
      >
        <Info
          size={18}
          className={`mt-[2px] flex-shrink-0 ${darkMode ? "text-gray-300" : "text-gray-600"
            }`}
        />
        <p>
          <span className="font-semibold">Note:</span>&nbsp;
          <span className="font-semibold text-red-600">Inactive items</span>{" "}
          are <span className="font-medium">hidden from learners</span> — they won’t
          appear in assessments, but you can still{" "}
          <span className="font-medium">view and edit them</span> here.
        </p>
      </div>

      <div
        className={`${darkMode
          ? "bg-gray-900 text-gray-200 border-gray-700"
          : "bg-gray-100/60 text-gray-700 border-gray-200"
          } p-4 rounded-md border text-sm leading-relaxed flex items-start gap-2 shadow-sm`}
      >
        <Info
          size={18}
          className={`mt-[2px] flex-shrink-0 ${darkMode ? "text-gray-300" : "text-gray-600"
            }`}
        />
        <p>
          <span className="font-semibold">Note:</span>&nbsp;
          Once any of the below items are{" "}
          <span className="font-semibold text-cyan-500">finalized </span>
          and used in an attempt by learners, a{" "}
          <span className="font-medium">snapshot</span> of its state
          is permanently stored. Any future edits to that level, question, or folder{" "}
          <span className="font-semibold text-red-600">will not reflect</span> in the learner's past attempts
          and <span className="font-medium">will cause data mismatches.</span> Make sure each item is{" "}
          <span className="font-medium">fully reviewed</span> before finalizing or using it in assessments.
        </p>
      </div>

      {Object.entries(ENTITY_CONFIG).map(([type, config]) => (
        <div
          key={type}
          className={`${darkMode ? "bg-gray-900/40 text-gray-200 border-gray-700" : "bg-white text-gray-700"} rounded-lg border border-gray-300 p-5 shadow-sm`}
        >
          <FoldersManager
            darkMode={darkMode}
            addItem={addItem}
            addItemButtonText={config.addText}
            items={(currentFolder, folderActive, allFolders, filter, viewMode, filterBloomsLevel) => {
              if (currentFolder && !entities[type]?.[currentFolder?._id || currentFolder]) {
                fetchEntities(type, currentFolder);
              }
              const folderKey = currentFolder?._id || currentFolder;
              const folderItems = entities[type]?.[folderKey] || [];
              return renderGrid(type, folderItems, folderActive, currentFolder, allFolders, filter, viewMode, filterBloomsLevel);
            }}
            title={config.title}
            emptyText={config.emptyText}
            area={type}
            onOpenFolder={(_, folder) => fetchEntities(type, folder)}
            onCloseModal={() => {
              setSelectedIds([]);
              setNotification(null);
            }}
            onReorder={(folder) => setReorderModal({ open: true, type, folder })}
            extraButtons={(folder) => {
              if (type !== "mcq") return null;
              const isMaster = folder?.isMaster;
              return (
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    setBulkUploadModal({ open: true, folderId: folder._id, contextFolder: folder });
                  }}
                  className={`flex items-center gap-2 text-white rounded-sm px-4 py-2 shadow-md border-none cursor-pointer transition-colors ${isMaster
                    ? "bg-amber-600/90 hover:bg-amber-700"
                    : "bg-blue-600 hover:bg-blue-700"
                    }`}
                >
                  <Upload size={16} />
                  Bulk Upload
                </Button>
              );
            }}
          />
        </div>
      ))}

      <ConfirmModal
        open={!!confirmDelete}
        onClose={() => {
          setConfirmDelete(null);
          setNotification(null);
        }}
        onConfirm={handleDelete}
        title={`Delete ${confirmDelete?.type || "Item"}`}
        message={`Are you sure you want to delete this ${confirmDelete?.type == "subjectivequestion"
          ? "question"
          : confirmDelete?.type == "mcq"
            ? "MCQ"
            : confirmDelete?.type == "level"
              ? "level"
              : "item"
          }?`}
        confirmText="Delete"
        darkMode={darkMode}
      />

      {editModal &&
        (() => {
          const { type, item, folderId, contextFolder } = editModal;
          const Modal = ENTITY_CONFIG[type]?.EditModal;
          if (!Modal) {
            console.warn("⚠️ No EditModal defined for type:", type);
            return null;
          }

          return (
            <Modal
              isOpen
              onClose={() => {
                setEditModal(null);
                setNotification(null);
              }}
              onRefresh={() => { fetchEntities(type, contextFolder || folderId); }}
              editingQuestion={item}
              editingLevel={item}
              editingMCQ={item}
              editingSystemPrompt={item}
              folderId={folderId}
              existingData={(() => {
                const data = entities[type]?.[folderId?._id || folderId];
                if (data) return data;

                // Fallback: search in context folder's data (important for Master Repository)
                const contextId = contextFolder?._id || contextFolder;
                const contextData = entities[type]?.[contextId];
                if (contextData) {
                  return contextData.filter(i => (i.folder?._id || i.folder) === (folderId?._id || folderId));
                }
                return [];
              })()}
            />
          );
        })()}

      <BulkUploadMCQModal
        isOpen={bulkUploadModal.open}
        onClose={() => {
          setBulkUploadModal({ open: false, folderId: null, contextFolder: null });
          setNotification(null);
        }}
        folderId={bulkUploadModal.folderId}
        onRefresh={() => fetchEntities("mcq", bulkUploadModal.contextFolder || bulkUploadModal.folderId)}
      />

      {reorderModal.open && (
        <ReorderModal
          isOpen={reorderModal.open}
          onClose={() => {
            setReorderModal({ open: false, type: null, folder: null });
            setNotification(null);
          }}
          onRefresh={() => fetchEntities(reorderModal.type, reorderModal.folder)}
          items={entities[reorderModal.type]?.[reorderModal.folder?._id || reorderModal.folder] || []}
          type={reorderModal.type}
          darkMode={darkMode}
          endpoint={ENTITY_CONFIG[reorderModal.type]?.reorderEndpoint}
        />
      )}
    </div>
  );
}

export default SectionManagement;
