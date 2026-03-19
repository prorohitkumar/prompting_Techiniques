import { useState, useEffect } from "react";
import ActiveStatusToggleButton from "../../../ui/ActiveStatusToggleButton.jsx";
import { Folder, LayoutGrid, Info } from "lucide-react";
import ActionButtons from "../../../ui/ActionButtons.jsx";
import FolderDetailsModal from "./FolderDetailsModal.jsx";

export default function FolderCard({
  folders: initialFolders,
  darkMode,
  deletingId,
  deleteError,
  onEditClick,
  onDeleteClick,
  updateFolder,
  area,
  addItem,
  addItemButtonText,
  items,
  onOpenFolder,
  extraButtons,
  onCloseModal,
  onReorder
}) {
  const [folders, setFolders] = useState(initialFolders);
  const [detailsModal, setDetailsModal] = useState({ open: false, folder: null });
  const Icon = area === "prompt" ? Folder : LayoutGrid;

  useEffect(() => {
    setFolders(initialFolders);
  }, [initialFolders]);

  const handleToggle = (id) => {
    setFolders((prev) =>
      prev.map((f) => (f._id === id ? { ...f, active: !f.active } : f))
    );
    const folder = folders.find((f) => f._id === id);
    if (folder) {
      updateFolder(id, {
        active: !folder.active,
        // keep attachments when toggling (non-prompt only)
        ...(area !== "prompt" && { attachments: folder.attachments || [] }),
      });
    }
  };

  return (
    <>
      <ul
        className={`grid gap-[1rem] sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 
          ${darkMode ? "text-white" : "text-blue-950"}`}
      >
        {[...folders].sort((a, b) => (b.isMaster ? 1 : 0) - (a.isMaster ? 1 : 0)).map((folder) => {
          const attachments = Array.isArray(folder.attachments)
            ? folder.attachments
            : [];

          // Build tooltip content grouped by company -> departments
          const tooltipContent =
            attachments.length > 0
              ? attachments
                .map((a) => {
                  const header = `${a.company_name || a.company_id || "(Company)"}`;
                  const departmentLines = (a.departments || [])
                    .map((o) => `  ↳ ${o.department_name || o.department_id}`)
                    .join("\n");
                  return departmentLines ? `${header}\n${departmentLines}` : header;
                })
                .join("\n\n")
              : "";

          const hasAttachments = attachments.length > 0;

          return (
            <li
              key={folder._id}
              title={folder.description || folder.name}
              className={`relative flex flex-col rounded-md border shadow-md transition-all duration-200 overflow-visible cursor-pointer
                ${folder.isMaster
                  ? darkMode
                    ? "bg-gradient-to-br from-amber-900/40 to-gray-900 border-amber-700/50 hover:border-amber-500 shadow-[0_0_15px_rgba(251,191,36,0.1)] ring-1 ring-amber-500/20"
                    : "bg-gradient-to-br from-amber-600/40 to-white border-amber-300 hover:border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.15)] ring-1 ring-amber-200"
                  : darkMode
                    ? folder.active
                      ? "bg-gray-800 border-gray-800 hover:border-gray-600 hover:bg-gray-700"
                      : "bg-gray-700 border-gray-900 opacity-40"
                    : folder.active
                      ? "bg-gray-50 border-gray-200 hover:border-gray-400 hover:bg-gray-100"
                      : "bg-gray-200 border-gray-300 opacity-60"
                }
                ${area === "prompt" ? "aspect-[4/2.2]" : "aspect-[4/2.4]"}`}
              onClick={() => {
                setDetailsModal({ open: true, folder });
                if (onOpenFolder) onOpenFolder(area, folder);
              }}
            >
              {/* top bar */}
              <div className="flex items-center justify-between p-[0.8rem]">
                <Icon
                  className={`w-[1.2rem] h-[1.2rem] flex-shrink-0 ${darkMode ? "text-white" : "text-black"
                    }`}
                />
                <ActionButtons
                  onEdit={() => onEditClick(folder)}
                  onDelete={() => onDeleteClick(folder._id)}
                  deleting={deletingId === folder._id}
                  darkMode={darkMode}
                  showEdit={!folder.isMaster}
                  showDelete={!folder.isMaster}
                />
              </div>

              {/* name + desc */}
              <div className="flex flex-col gap-[0.3rem] px-[0.8rem] pb-[2.5rem] flex-grow relative">
                <span className="font-medium text-sm line-clamp-1 break-words">
                  {folder.name}
                </span>
                {folder.description && (
                  <span className="text-xs opacity-70 max-sm:line-clamp-3 max-lg:line-clamp-1 lg:line-clamp-2 break-words">
                    {folder.description}
                  </span>
                )}

                {/* Attachment indicator (skip for area = prompt) */}
                {area !== "prompt" && !folder.isMaster && (
                  <>
                    {hasAttachments ? (
                      <div className="absolute bottom-[0.4rem] left-[0.8rem] group">
                        <div className="relative inline-flex items-center gap-1">
                          <Info
                            size={15}
                            className={`${darkMode
                              ? "text-cyan-400 group-hover:text-cyan-300"
                              : "text-cyan-700 group-hover:text-cyan-900"
                              } cursor-pointer`}
                          />
                          <span
                            className={`text-[11px] ${darkMode ? "text-cyan-300" : "text-cyan-800"
                              } opacity-80`}
                          >
                            Assigned
                          </span>

                          {/* tooltip */}
                          {/* Tooltip */}
                          <div
                            className={`absolute z-50 hidden group-hover:block whitespace-pre-wrap text-xs text-left
    ${darkMode
                                ? "bg-black text-gray-100 border-gray-700"
                                : "bg-white text-gray-900 border-gray-300"
                              }
    border rounded-md shadow-xl px-3 py-2 bottom-[150%] left-1/2 -translate-x-1/2 w-max max-w-[300px]`}
                          >
                            {attachments.map((a, i) => (
                              <div key={i} className="mb-3 last:mb-0">
                                <div
                                  className={`font-medium mb-1 ${darkMode ? "text-gray-100" : "text-gray-900"
                                    }`}
                                >
                                  Company:&nbsp;
                                  <span className="font-normal">
                                    {a.company_name || a.company_id || "Unknown"}
                                  </span>
                                </div>

                                {(a.departments || []).length > 0 ? (
                                  <div className="ml-3">
                                    <div
                                      className={`font-medium mb-1 ${darkMode ? "text-gray-300" : "text-gray-700"
                                        }`}
                                    >
                                      Assigned Departments:
                                    </div>
                                    <ul className="space-y-[1px] list-none ml-2">
                                      {a.departments.map((o, j) => (
                                        <li
                                          key={j}
                                          className={`leading-tight ${darkMode ? "text-gray-400" : "text-gray-600"
                                            } before:content-['–'] before:mr-1`}
                                        >
                                          {o.department_name || o.department_id}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ) : (
                                  <div
                                    className={`ml-3 italic text-[11px] ${darkMode ? "text-gray-400" : "text-gray-600"
                                      }`}
                                  >
                                    No departments assigned
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>

                        </div>
                      </div>
                    ) : (
                      <div className="absolute bottom-[0.6rem] left-[0.8rem]">
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full border ${darkMode
                            ? "border-gray-400 text-white"
                            : "border-gray-500 text-black"
                            }`}
                        >
                          Not assigned
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* toggle (skip for prompt area) */}
              {area !== "prompt" && !folder.isMaster && (
                <div className="absolute bottom-[0.6rem] right-[0.8rem] flex items-center gap-1.5">
                  <ActiveStatusToggleButton
                    active={folder.active}
                    darkMode={darkMode}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggle(folder._id);
                    }}
                    className={`relative inline-flex items-center h-5 w-10 rounded-full transition-colors duration-50 ease-in-out focus:outline-none
                    ${folder.active
                        ? darkMode
                          ? "bg-green-500"
                          : "bg-green-400"
                        : darkMode
                          ? "bg-gray-600"
                          : "bg-gray-300"
                      }`}
                  >
                    <span
                      className={`inline-block w-4 h-4 transform rounded-full bg-white shadow-md transition-transform duration-50 ease-in-out ${folder.active ? "translate-x-5" : "translate-x-0.5"
                        }`}
                    />
                  </button>
                </div>
              )}

              {/* delete error */}
              {deleteError && deletingId === folder._id && (
                <div className="absolute bottom-[0.5rem] left-[1rem] right-[1rem] text-red-500 text-xs line-clamp-1">
                  {deleteError}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* details modal */}
      <FolderDetailsModal
        open={detailsModal.open}
        onClose={() => {
          setDetailsModal({ open: false, folder: null });
          if (onCloseModal) onCloseModal();
        }}
        folder={detailsModal.folder}
        allFolders={folders}
        darkMode={darkMode}
        onEditClick={onEditClick}
        area={area}
        addItem={addItem}
        addItemButtonText={addItemButtonText}
        items={items}
        extraButtons={extraButtons}
        onReorder={onReorder}
      />
    </>
  );
}
