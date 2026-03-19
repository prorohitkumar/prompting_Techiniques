import { useState, useEffect } from "react";
import Shimmer from "../../../ui/Shimmer.jsx";
import { AlertCircle } from "lucide-react";
import ConfirmModal from "../../../ui/ConfirmModal.jsx";
import FolderEditPopUp from "./FolderEditPopUp.jsx";
import FolderCard from "./FolderCard.jsx";
import Button from "../../../ui/Button.jsx";
import { apiEndpoints } from "../../../../apiEndpoints.js";
import api from "../../../../services/api.js";
import AppNotification from "../../../ui/AppNotification.jsx";

function FoldersManager({
  darkMode,
  addItem,
  addItemButtonText,
  items,
  children,
  createButton,
  title = "",
  emptyText = "No folders found. Create one to organize your items!",
  area = "",
  onOpenFolder,
  extraButtons,
  onCloseModal,
  onReorder
}) {
  const [folders, setFolders] = useState([]);
  const [notification, setNotification] = useState(null);
  const [foldersError, setFoldersError] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newFolder, setNewFolder] = useState({ name: "", description: "" });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);
  const [editingFolderId, setEditingFolderId] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFolder, setEditFolder] = useState({ name: "", description: "" });
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, folderId: null });
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchFolders();
    // eslint-disable-next-line
  }, []);

  const fetchFolders = async () => {
    setFoldersError(null);

    if (folders.length === 0) {
      setInitialLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const data = await getAllFolders({ area });
      setFolders(data);
    } catch (error) {
      setFoldersError(error.message || "Failed to load folders");
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  };


  async function getAllFolders(params = {}) {
    const res = await api.get(apiEndpoints.FOLDERS, { params: { ...params } });
    return res.data;
  }

  async function createFolder(folderData) {
    const res = await api.post(apiEndpoints.FOLDERS, folderData);
    return res.data;
  }

  async function updateFolder(id, folderData) {
    const res = await api.put(apiEndpoints.FOLDER(id), folderData);
    fetchFolders();

    return res.data;
  }

  async function deleteFolder(id) {
    const res = await api.delete(apiEndpoints.FOLDER(id));
    return res.data;
  }

  const handleEditClick = (folder) => {
    setEditingFolderId(folder._id);
    setEditFolder({
      name: folder.name,
      description: folder.description || "",
      attachments: Array.isArray(folder.attachments) ? folder.attachments : [],
    });
    setEditError(null);
    setShowEditModal(true);
  };

  const handleDeleteFolder = (id) => {
    setConfirmDelete({ open: true, folderId: id });
  };

  const confirmDeleteFolder = async () => {
    const id = confirmDelete.folderId;
    setDeletingId(id);
    setDeleteError(null);
    setConfirmDelete({ open: false, folderId: null });

    setFolders(prev => prev.filter(f => f._id !== id));

    try {
      await deleteFolder(id);
      setNotification({ message: "Deleted successfully", type: "success" });
      // Optional background sync
      fetchFolders();
    } catch (error) {
      setNotification({ message: "Failed to delete", type: "error" });
      setDeleteError(
        error.response?.data?.error ||
        error.message ||
        "Failed to delete"
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleEditFolder = async (updatedFolderData) => {
    setEditing(true);
    setEditError(null);
    try {
      await updateFolder(editingFolderId, {
        ...updatedFolderData,
        area,
        attachments: Array.isArray(updatedFolderData.attachments)
          ? updatedFolderData.attachments
          : [],
      });
      setEditingFolderId(null);
      setEditFolder({ name: "", description: "" });
      setShowEditModal(false);
      fetchFolders();
    } catch (error) {
      let msg =
        error.response?.data?.error ||
        error.message ||
        "Failed to update folder";
      if (msg.includes("E11000") && msg.includes("duplicate key")) {
        msg = "Another folder with the same name already exists in this area.";
      }
      setEditError(msg);
    } finally {
      setEditing(false);
    }
  };

  const handleCreateFolder = async (newFolderData) => {
    setCreating(true);
    setCreateError(null);
    try {
      await createFolder({
        ...newFolderData,
        area,
        attachments: Array.isArray(newFolderData.attachments)
          ? newFolderData.attachments
          : [],
      });
      setNewFolder({ name: "", description: "" });
      setShowCreate(false);
      fetchFolders();
    } catch (error) {
      let msg =
        error.response?.data?.error ||
        error.message ||
        "Failed to create folder";
      if (msg.includes("E11000") && msg.includes("duplicate key")) {
        msg = "Another folder with the same name already exists in this area.";
      }
      setCreateError(msg);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mb-6 w-full">
      {/* Confirm Delete */}
      <ConfirmModal
        open={confirmDelete.open}
        onClose={() => setConfirmDelete({ open: false, folderId: null })}
        onConfirm={confirmDeleteFolder}
        title={`Delete ${area === "prompt" ? "Folder" : "Section"}`}
        message={
          <>
            Are you sure you want to delete this {area === "prompt" ? "folder" : "section"}?
            <br /> <br />
            <span className={`flex gap-2 ${darkMode ? "text-rose-400" : "text-rose-600"} text-xs`}><AlertCircle size={16} />Deleting this {area === "prompt" ? "folder" : "section"} will remove all its contents and cannot be undone.</span>
          </>
        }
        confirmText={"Delete"}
        darkMode={darkMode}
      />

      {notification && (
        <AppNotification
          message={notification.message}
          type={notification.type}
          duration={2000}
          onClose={() => setNotification(null)}
        />
      )}

      {/* Folders Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <span
          className={`font-semibold text-lg sm:text-xl ${darkMode ? "text-cyan-300" : "text-cyan-800"
            }`}
        >
          {title}
        </span>

        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          {createButton}
          <Button
            onClick={() => setShowCreate(true)}
          >
            + Create {area === "prompt" ? "Folder" : area === "level" ? "Game" : "Category"}
          </Button>
        </div>
      </div>

      {/* Folders Grid / State */}
      {initialLoading ? (
        // Only show shimmer on very first load
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Shimmer
              key={i}
              className='rounded-md border aspect-[4/2] border-transparent'
            />
          ))}
        </div>
      ) : foldersError ? (
        <div className="text-red-500 text-sm">{foldersError}</div>
      ) : folders.length === 0 ? (
        <div className="text-gray-400 text-sm italic">{emptyText}</div>
      ) : (
        <>
          {refreshing && (
            <div
              className={`text-xs mb-2 ${darkMode ? "text-gray-400" : "text-gray-500"
                } italic`}
            >
            </div>
          )}
          <FolderCard
            folders={folders}
            darkMode={darkMode}
            deletingId={deletingId}
            deleteError={deleteError}
            onEditClick={handleEditClick}
            onDeleteClick={handleDeleteFolder}
            updateFolder={updateFolder}
            area={area}
            addItem={addItem}
            addItemButtonText={addItemButtonText}
            items={(currentFolder, folderActive, filter, viewMode, filterBloomsLevel) => items(currentFolder, folderActive, folders, filter, viewMode, filterBloomsLevel)}
            onOpenFolder={onOpenFolder}
            extraButtons={extraButtons}
            onCloseModal={onCloseModal}
            onReorder={onReorder}
          >
            {children && children(folders)}
          </FolderCard>
        </>
      )}


      {/* Create Folder Modal */}
      <FolderEditPopUp
        area={area}
        open={showCreate}
        onClose={() => {
          setShowCreate(false);
          setCreateError(null);
          setNewFolder({ name: "", description: "" });
          setNotification(null);
        }}
        onSubmit={handleCreateFolder}
        folder={newFolder}
        setFolder={setNewFolder}
        loading={creating}
        error={
          createError && (
            <span className="flex items-center gap-1 text-red-500 text-sm">
              <AlertCircle className="w-4 h-4" />
              {createError}
            </span>
          )
        }
        darkMode={darkMode}
        type={area === "prompt" ? "Folders" : "Sections"}
        createOrEdit={"Create"}
      />

      {/* Edit Folder Modal */}
      <FolderEditPopUp
        key={showEditModal ? editingFolderId || "create" : "closed"}
        area={area}
        open={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingFolderId(null);
          setEditError(null);
          setNotification(null);
        }}
        onSubmit={handleEditFolder}
        folder={editFolder}
        setFolder={setEditFolder}
        loading={editing}
        error={
          editError && (
            <span className="flex items-center gap-1 text-red-500 text-sm">
              <AlertCircle className="w-4 h-4" />
              {editError}
            </span>
          )
        }
        darkMode={darkMode}
        type={area === "prompt" ? "Folders" : "Sections"}
        createOrEdit={"Edit"}
      />
    </div>
  );
}

export default FoldersManager;
