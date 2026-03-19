import { useState, useEffect } from "react";
import ReactDOM from "react-dom";
import ModalContainer from "../../ui/ModalContainer";
import Button from "../../ui/Button";
import CancelButton from "../../ui/CancelButton";
import AppNotification from "../../ui/AppNotification";
import api from "../../../services/api";
import { apiEndpoints } from "../../../apiEndpoints";
import { useDarkMode } from "../../../context/DarkModeContext";
import { Download, Upload, FileText, AlertCircle } from "lucide-react";

const BulkUploadMCQModal = ({
    isOpen,
    onClose,
    onRefresh,
    folderId
}) => {
    const { darkMode } = useDarkMode();
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [notification, setNotification] = useState(null);
    const [serverErrors, setServerErrors] = useState(null);
    const [isDragging, setIsDragging] = useState(false);

    // Reset state whenever the modal opens or closes
    useEffect(() => {
        setFile(null);
        setNotification(null);
        setServerErrors(null);
        setLoading(false);
        setIsDragging(false);
    }, [isOpen]);

    const handleClose = () => {
        setFile(null);
        setNotification(null);
        setServerErrors(null);
        setIsDragging(false);
        onClose();
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        setServerErrors(null);

        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile && (droppedFile.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" || droppedFile.name.endsWith(".xlsx"))) {
            setFile(droppedFile);
        } else {
            setNotification({ message: "Please upload a valid .xlsx file.", type: "error" });
            setFile(null);
        }
    };

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        setServerErrors(null);
        if (selectedFile && (selectedFile.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" || selectedFile.name.endsWith(".xlsx"))) {
            setFile(selectedFile);
        } else {
            setNotification({ message: "Please upload a valid .xlsx file.", type: "error" });
            setFile(null);
        }
    };

    const handleDownloadTemplate = async () => {
        try {
            const response = await api.get(apiEndpoints.DOWNLOAD_MCQ_BULK_UPLOAD_TEMPLATE, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'MCQ_Bulk_Upload_Template.xlsx');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error("Template download failed:", error);
            setNotification({ message: "Failed to download template.", type: "error" });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!file) {
            setNotification({ message: "Please select a file.", type: "error" });
            return;
        }

        setServerErrors(null);
        const formData = new FormData();
        formData.append("file", file);
        formData.append("folderId", folderId);

        setLoading(true);
        try {
            const res = await api.post(apiEndpoints.BULK_UPLOAD_MCQ_QUESTIONS, formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });

            setNotification({ message: res.data.message || "Questions uploaded successfully!", type: "success" });

            // Clear file immediately
            setFile(null);

            setTimeout(() => {
                onRefresh?.();
                handleClose();
            }, 1500);
        } catch (err) {
            console.error("Upload failed:", err);
            const errorData = err.response?.data;
            if (errorData?.details && Array.isArray(errorData.details)) {
                setServerErrors(errorData.details);
                setNotification({ message: errorData.error || "Validation failed", type: "error" });
            } else {
                const msg = errorData?.error || errorData?.message || "Upload failed. Please check the Excel format.";
                setNotification({ message: msg, type: "error" });
            }
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return ReactDOM.createPortal(
        <ModalContainer
            open={isOpen}
            onClose={handleClose}
            title="Bulk Upload MCQs"
            darkMode={darkMode}
            width="max-w-2xl w-full"
        >
            {notification && (
                <AppNotification
                    {...notification}
                    duration={serverErrors ? 5000 : 3000}
                    onClose={() => setNotification(null)}
                />
            )}

            <div className="space-y-6 px-1">
                {/* Instructions Section */}
                <div className={`${darkMode ? "bg-blue-900/10 border-blue-800/50" : "bg-blue-50 border-blue-200"} border p-4 rounded-lg flex items-start gap-3`}>
                    <AlertCircle className={`${darkMode ? "text-blue-400" : "text-blue-600"} shrink-0`} size={20} />
                    <div className="text-xs sm:text-sm">
                        <p className={`font-semibold mb-2 ${darkMode ? "text-blue-300" : "text-blue-800"}`}>Important Checklist:</p>
                        <ul className={`grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                            <li className="flex items-start gap-1"><span>•</span> <span><b>Mandatory:</b> Question, Option 1 & 2, Correct Indices, Rationale, Sub-dimension.</span></li>
                            <li className="flex items-start gap-1"><span>•</span> <span><b>Bloom Levels:</b> remember, understand, apply, analyze, evaluate, create.</span></li>
                            <li className="flex items-start gap-1"><span>•</span> <span><b>Question Type:</b> Use "single" or "multiple".</span></li>
                            <li className="flex items-start gap-1"><span>•</span> <span><b>Dim & Sub-dim:</b> Both names must exactly match existing metrics (see template).</span></li>
                            <li className="flex items-start gap-1"><span>•</span> <span><b>Question Num:</b> This column is ignored; the system auto-assigns numbers sequentially.</span></li>
                        </ul>
                    </div>
                </div>

                <div className="flex justify-center">
                    <button
                        type="button"
                        onClick={handleDownloadTemplate}
                        className={`group flex items-center gap-2 px-5 py-2.5 cursor-pointer rounded-md text-sm font-semibold transition-all border ${darkMode
                            ? "bg-gray-800 text-gray-200 border-gray-700 hover:bg-gray-700 hover:border-gray-600"
                            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50 shadow-sm"
                            }`}
                    >
                        <Download size={18} className="group-hover:translate-y-0.5 transition-transform" />
                        Download Instructions & Template
                    </button>
                </div>

                {/* Server Errors Section */}
                {serverErrors && (
                    <div className={`border rounded-lg overflow-hidden ${darkMode ? "border-red-900/50 bg-red-900/10" : "border-red-200 bg-red-50"}`}>
                        <div className={`px-4 py-2 font-semibold text-sm border-b flex items-center gap-2 ${darkMode ? "bg-red-900/20 border-red-900/50 text-red-400" : "bg-red-100 border-red-200 text-red-700"}`}>
                            <AlertCircle size={16} />
                            Critical Issues Found in File
                        </div>
                        <div className="max-h-48 overflow-y-auto custom-scroll">
                            <table className="w-full text-left text-xs">
                                <thead className={darkMode ? "bg-gray-800/50" : "bg-gray-200/50"}>
                                    <tr>
                                        <th className="px-4 py-2 font-bold w-16">Row</th>
                                        <th className="px-4 py-2 font-bold">Errors</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {serverErrors.map((err, i) => (
                                        <tr key={i} className={`border-t ${darkMode ? "border-red-900/30" : "border-red-100"}`}>
                                            <td className="px-4 py-2 align-top font-mono">{err.row}</td>
                                            <td className="px-4 py-2">
                                                <ul className="list-disc ml-3 space-y-1">
                                                    {err.errors.map((e, j) => (
                                                        <li key={j} className={darkMode ? "text-red-300/80" : "text-red-600"}>{e}</li>
                                                    ))}
                                                </ul>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* File Upload */}
                    <div>
                        <label className={`block font-semibold text-sm mb-2 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                            Upload Revised File <span className="text-red-500">*</span>
                        </label>
                        <div
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            className={`relative border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center transition-all duration-300 ${isDragging
                                ? (darkMode ? "border-blue-400 bg-blue-400/10 scale-[1.02] shadow-[0_0_20px_rgba(59,130,246,0.15)]" : "border-blue-500 bg-blue-50 scale-[1.02] shadow-lg")
                                : file
                                    ? (darkMode ? "border-emerald-500/50 bg-emerald-500/5 shadow-inner" : "border-emerald-500 bg-emerald-50 shadow-inner")
                                    : (darkMode ? "border-gray-700 hover:border-blue-500/50 bg-gray-800/20" : "border-gray-300 hover:border-blue-400 bg-gray-50")
                                }`}
                        >
                            <input
                                type="file"
                                accept=".xlsx"
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            {file ? (
                                <div className="text-center">
                                    <div className={`mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-3 ${darkMode ? "bg-emerald-900/30 text-emerald-400" : "bg-emerald-100 text-emerald-600"}`}>
                                        <FileText size={24} />
                                    </div>
                                    <span className={`block text-sm font-bold ${darkMode ? "text-emerald-400" : "text-emerald-700"}`}>{file.name}</span>
                                    <span className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-500"}`}>Ready to upload • {(file.size / 1024).toFixed(1)} KB</span>
                                </div>
                            ) : (
                                <div className="text-center">
                                    <div className={`mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-3 ${darkMode ? "bg-gray-700 text-gray-400" : "bg-gray-200 text-gray-500"}`}>
                                        <Upload size={24} />
                                    </div>
                                    <span className={`block text-sm font-medium ${darkMode ? "text-gray-300" : "text-gray-700"}`}>Drag and drop your Excel file here</span>
                                    <span className="text-xs text-gray-500 mt-1">Supports .xlsx formats only</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-6 border-t border-gray-700/30">
                        <CancelButton onClick={onClose} disabled={loading} className="px-6" />
                        <Button loading={loading} type="submit" disabled={!file || loading} className="px-8 cursor-pointer bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20">
                            Start Bulk Upload
                        </Button>
                    </div>
                </form>
            </div>
        </ModalContainer>,
        document.body
    );
};

export default BulkUploadMCQModal;
