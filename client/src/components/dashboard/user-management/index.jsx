import { useState, useEffect } from "react";
import { apiEndpoints } from "../../../apiEndpoints.js";
import api from "../../../services/api.js";
import { Users, Crown, User, CheckCircle, Download } from "lucide-react";
import Loader from "../../ui/Loader.jsx";
import Shimmer from "../../ui/Shimmer.jsx";
import ConfirmModal from "../../ui/ConfirmModal.jsx";
import AppNotification from "../../ui/AppNotification.jsx";
import UserTable from "./UserTable.jsx";
import Pagination from "../../ui/Pagination.jsx";
import UserDetailsModal from "./UserDetailsModal/index.jsx";

function UserManagement({ userObj, isAdmin, isSuperAdmin, darkMode, themeColors }) {
  const [notif, setNotif] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedUserDetails, setSelectedUserDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedAttemptType, setSelectedAttemptType] = useState("MCQ");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig] = useState({ key: null, direction: "asc" });
  const usersPerPage = 20;
  const ITEMS_PER_PAGE = 20;
  const [l1Page, setL1Page] = useState(1);
  const [l2Page, setL2Page] = useState(1);
  const [l3Page, setL3Page] = useState(1);
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    setL2Page(1);
    setL3Page(1);
  }, [selectedAttemptType]);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    setLoadingCompanies(true);
    try {
      const res = await api.get(apiEndpoints.COMPANY);
      setCompanies(res.data);

      if (Array.isArray(res.data) && res.data.length > 0) {
        if (isSuperAdmin) {
          const firstCompany = res.data[0].company_id;
          setSelectedCompany(firstCompany);
          fetchUsers(firstCompany);
        } else if (isAdmin && userObj?.company_name) {
          // --- match admin’s company by name ---
          const matchedCompany = res.data.find(
            (company) =>
              company.company_name?.trim().toLowerCase() ===
              userObj.company_name?.trim().toLowerCase()
          );
          if (matchedCompany) {
            setSelectedCompany(matchedCompany.company_id);
            fetchUsers(matchedCompany.company_id);
          } else {
            setNotif({
              msg: "Your company could not be found.",
              type: "error",
            });
          }
        } else if (!isSuperAdmin && !userObj?.company_name) {
          setNotif({
            msg: "No company assigned to your account.",
            type: "warning",
          });
        }
      }
    } catch (err) {
      console.error("Failed to fetch companies:", err);
      setNotif({
        msg: "Couldn't load companies. Please check your connection and try again.",
        type: "error",
      });
    } finally {
      setLoadingCompanies(false);
    }
  };


  const fetchUsers = async (companyId = null) => {
    setLoadingUsers(true);
    try {
      const res = await api.get(apiEndpoints.USER_ADMIN_ALL, {
        params: { companyId: companyId ?? "null" },
      });
      setUsers(res.data);
    } catch {
      setNotif({
        msg: "Couldn't load users. Please check your connection and try again.",
        type: "error",
      });
    } finally {
      setLoadingUsers(false);
      setLoading(false);
    }
  };

  const getSortedData = () => {
    if (!sortConfig.key) return users;

    return [...users].sort((a, b) => {
      if (sortConfig.key === "role") {
        const roleOrder = { user: 1, admin: 2, '5up3radm1n': 3 };
        const aRole = roleOrder[a.role] || 0;
        const bRole = roleOrder[b.role] || 0;
        return sortConfig.direction === "asc" ? aRole - bRole : bRole - aRole;
      }

      if (a[sortConfig.key] < b[sortConfig.key])
        return sortConfig.direction === "asc" ? -1 : 1;
      if (a[sortConfig.key] > b[sortConfig.key])
        return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  };

  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = getSortedData().slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(users.length / usersPerPage);
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  const viewDetails = async (userId) => {
    try {
      setSelectedUserDetails({ loading: true });
      const res = await api.get(apiEndpoints.USER_DETAILS(userId), {
        params: {
          mcqResponses: true,
          levelResponses: true,
          subjectiveResponses: true,
          progress: true,
        },
      });
      setSelectedUserDetails(res.data);
    } catch (error) {
      console.error("⚠️ Error fetching user details:", error);
      setSelectedUserDetails(null);
      setNotif({
        msg: "Couldn't load user details. Please check your connection and try again.",
        type: "error",
      });
    }
  };

  const handleExportReport = async () => {
    if (!selectedCompany) {
      setNotif({ msg: "Please select a company first.", type: "warning" });
      return;
    }
    try {
      setNotif({ msg: "Generating report...", type: "info" });
      const response = await api.get(apiEndpoints.COMPANY_EXPORT_REPORT(selectedCompany), {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const companyName = companies.find(o => o.company_id === selectedCompany)?.company_name || 'Company';
      link.setAttribute('download', `${companyName}_Assessment_Report.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setNotif({ msg: "Report downloaded successfully!", type: "success" });
    } catch (error) {
      console.error("Export failed:", error);

      // If responseType is blob, the error is also a blob
      if (error.response && error.response.data instanceof Blob) {
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const errorData = JSON.parse(reader.result);
            setNotif({
              msg: errorData.message || "No assessment data found for this company.",
              type: error.response.status === 404 ? "warning" : "error"
            });
          } catch (e) {
            setNotif({ msg: "Failed to export report. No assessment data found.", type: "error" });
          }
        };
        reader.readAsText(error.response.data);
      } else {
        const msg = error.response?.data?.message || "Failed to export report. Please try again.";
        setNotif({ msg, type: "error" });
      }
    }
  };

  // --- helper: normalize to folder groups if backend ever returns flat arrays
  const toFolderGroups = (flatArray) => {
    if (!Array.isArray(flatArray)) return [];
    return [
      {
        folder: { id: null, name: "Uncategorized" },
        responses: flatArray,
      },
    ];
  };

  // Pass folder-grouped lists to the modal
  const getFilteredAttempts = () => {
    if (!selectedUserDetails) return { l2Attempts: [], l3Attempts: [] };

    // use the grouped arrays, not flat ones
    const l2Attempts = selectedUserDetails.subjectiveResponsesByFolder || [];
    const l3Attempts = selectedUserDetails.levelResponsesByFolder || [];

    return { l2Attempts, l3Attempts };
  };

  const formatDate = (dateString) =>
    new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div
      className={`${themeColors.tableBg[darkMode ? "dark" : "light"]
        } rounded-md shadow-xl flex flex-col mb-12`}    >
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8 gap-6 p-4">
        {/* Title */}
        <div className="flex-shrink-0">
          <h1
            className={`text-2xl sm:text-3xl font-bold ${darkMode ? "text-cyan-300" : "text-cyan-800"
              }`}
          >
            User Management
          </h1>
        </div>

        {/* Stats section */}
        {loading ? (
          <div className="flex flex-row max-sm:flex-col max-lg:justify-center gap-4 w-full lg:w-auto">
            <Shimmer className="w-full sm:w-43 h-17 rounded-xl" />
            <Shimmer className="w-full sm:w-43 h-17 rounded-xl" />
            <Shimmer className="w-full sm:w-43 h-17 rounded-xl" />
          </div>
        ) : (
          <div
            className="flex flex-row max-sm:flex-col max-lg:justify-center items-stretch sm:items-center justify-end gap-4 w-full lg:w-auto"
          >
            {/* Admins */}
            <div
              className={`flex items-center gap-3 rounded-lg border transition-all px-4 py-3 w-full sm:w-44
          ${darkMode
                  ? "border-gray-700 bg-gray-900/60 hover:bg-gray-800/80"
                  : "border-gray-200 bg-white hover:bg-blue-50 shadow-sm"
                }`}
            >
              <div
                className={`p-2 rounded-md flex-shrink-0 ${darkMode ? "bg-yellow-500/10" : "bg-yellow-100"
                  }`}
              >
                <Crown
                  size={18}
                  className={darkMode ? "text-yellow-400" : "text-yellow-600"}
                />
              </div>
              <div className="flex flex-row sm:flex-col items-baseline leading-tight">
                <span
                  className={`text-lg font-semibold ${darkMode ? "text-gray-100" : "text-gray-800"
                    }`}
                >
                  {users.filter(
                    (u) => u.role === "admin" || u.role === "5up3radm1n"
                  ).length}
                </span>
                <span
                  className={`text-[11px] tracking-wide ${darkMode ? "text-gray-400" : "text-gray-500"
                    } ml-1 sm:ml-0`}
                >
                  Admins
                </span>
              </div>
            </div>

            {/* Users */}
            <div
              className={`flex items-center gap-3 rounded-lg border transition-all px-4 py-3 w-full sm:w-44
          ${darkMode
                  ? "border-gray-700 bg-gray-900/60 hover:bg-gray-800/80"
                  : "border-gray-200 bg-white hover:bg-emerald-50 shadow-sm"
                }`}
            >
              <div
                className={`p-2 rounded-md flex-shrink-0 ${darkMode ? "bg-emerald-500/10" : "bg-emerald-100"
                  }`}
              >
                <User
                  size={18}
                  className={darkMode ? "text-emerald-400" : "text-emerald-600"}
                />
              </div>
              <div className="flex flex-row sm:flex-col items-baseline leading-tight">
                <span
                  className={`text-lg font-semibold ${darkMode ? "text-gray-100" : "text-gray-800"
                    }`}
                >
                  {users.filter((u) => u.role === "user").length}
                </span>
                <span
                  className={`text-[11px] tracking-wide ${darkMode ? "text-gray-400" : "text-gray-500"
                    } ml-1 sm:ml-0`}
                >
                  Users
                </span>
              </div>
            </div>

            {/* Total */}
            <div
              className={`flex items-center gap-3 rounded-lg border transition-all px-4 py-3 w-full sm:w-44
          ${darkMode
                  ? "border-gray-700 bg-gray-900/60 hover:bg-gray-800/80"
                  : "border-gray-200 bg-white hover:bg-purple-50 shadow-sm"
                }`}
            >
              <div
                className={`p-2 rounded-md flex-shrink-0 ${darkMode ? "bg-purple-500/10" : "bg-purple-100"
                  }`}
              >
                <Users
                  size={18}
                  className={darkMode ? "text-purple-400" : "text-purple-600"}
                />
              </div>
              <div className="flex flex-row sm:flex-col items-baseline leading-tight">
                <span
                  className={`text-lg font-semibold ${darkMode ? "text-gray-100" : "text-gray-800"
                    }`}
                >
                  {users.length}
                </span>
                <span
                  className={`text-[11px] tracking-wide ${darkMode ? "text-gray-400" : "text-gray-500"
                    } ml-1 sm:ml-0`}
                >
                  Total
                </span>
              </div>
            </div>
          </div>
        )}
      </div>


      {/* === Companies Grid === */}
      {isSuperAdmin && (
        <div
          className={`rounded-md p-6 mb-10`}
        >
          <h2
            className={`text-xl font-bold mb-5 ${darkMode ? "text-cyan-300" : "text-cyan-800"
              }`}
          >
            Companies
          </h2>

          {loadingCompanies ? (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {[...Array(3)].map((_, i) => (
                <div
                  key={i}
                  className={`rounded-xl border p-5 flex flex-col justify-between ${darkMode
                    ? "bg-[#0f172a] border-gray-700"
                    : "bg-white border-gray-200"
                    }`}
                >
                  <div className="flex flex-col gap-3">
                    {/* Company name shimmer */}
                    <Shimmer className="h-5 w-3/4 rounded-md" />
                    {/* Date shimmer */}
                    <Shimmer className="h-4 w-1/2 rounded-md" />
                  </div>

                  <div className="flex items-center justify-between mt-5">
                    {/* Users count shimmer */}
                    <Shimmer className="h-5 w-1/3 rounded-md" />
                    {/* Selected tag shimmer */}
                    <Shimmer className="h-5 w-1/4 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : companies.length === 0 ? (

            <p className="text-sm text-gray-500 text-center py-6">
              No companies found.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {companies.map((company) => (
                <div
                  key={company.company_id || company.company_name}
                  onClick={() => {
                    setSelectedCompany(company.company_id);
                    fetchUsers(company.company_id);
                  }}
                  className={`cursor-pointer rounded-xl border transition-all p-5 flex flex-col justify-between hover:scale-[1.02] hover:shadow-lg
            ${darkMode
                      ? selectedCompany === company.company_id
                        ? "bg-[#1e293b] border-cyan-500 shadow-sm"
                        : "bg-[#0f172a] border-gray-700 hover:border-cyan-500 hover:bg-[#162238]"
                      : selectedCompany === company.company_id
                        ? "bg-cyan-100 border-cyan-400 shadow-sm"
                        : "bg-white border-gray-200 hover:border-cyan-400 hover:bg-cyan-50"}`}
                >
                  <div>
                    <h3
                      className={`font-semibold text-lg truncate ${darkMode ? "text-gray-100" : "text-gray-800"
                        }`}
                    >
                      {
                        company.company_name || "Unnamed Company"
                      }

                    </h3>
                    <p
                      className={`text-xs mt-1 ${darkMode ? "text-gray-400" : "text-gray-500"
                        }`}
                    >
                      Created {new Date(company.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-4 relative">
                    <div
                      className={`flex items-center gap-2 text-sm font-semibold ${darkMode ? "text-cyan-300" : "text-cyan-700"
                        }`}
                    >
                      <Users size={16} />
                      {company.userCount} Accounts
                    </div>

                    {selectedCompany === company.company_id && (
                      <div
                        className={`absolute right-0 flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md transition-all ${darkMode
                          ? "bg-cyan-900/40 text-cyan-300 border border-cyan-700"
                          : "bg-cyan-50 text-cyan-700 border border-cyan-200"
                          }`}
                      >
                        <CheckCircle size={12} />
                        Selected
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedCompany !== undefined && (
        <>
          <div className="flex flex-wrap items-center justify-between mb-4 px-6 gap-3">
            <h2 className={`text-lg font-semibold ${darkMode ? "text-cyan-200" : "text-cyan-700"}`}>
              Users in {
                companies.find(o => o.company_id === selectedCompany)?.company_name || "Global"
              }
            </h2>
            {selectedCompany && (
              <button
                onClick={handleExportReport}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold transition-all border shadow-sm cursor-pointer
                  ${darkMode
                    ? "bg-emerald-600/20 border-emerald-500/50 text-emerald-400 hover:bg-emerald-600/30"
                    : "bg-emerald-200 border-emerald-400 text-emerald-700 hover:bg-emerald-300"
                  }`}
              >
                <Download size={16} />
                Export Assessment Report (Excel)
              </button>
            )}
          </div>

          {loadingUsers ? (
            <div className="p-10">
              <Loader />
            </div>
          ) : (
            <>
              <div className="px-6 pb-6">
                <UserTable
                  usersPerPage={usersPerPage}
                  indexOfFirstUser={indexOfFirstUser}
                  currentUsers={currentUsers}
                  darkMode={darkMode}
                  viewDetails={viewDetails}
                  themeColors={themeColors}
                />
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={paginate}
                />
              </div>
            </>
          )}
        </>
      )}



      {/* USER DETAILS MODAL */}
      <UserDetailsModal
        selectedUserDetails={selectedUserDetails}
        setSelectedUserDetails={setSelectedUserDetails}
        selectedAttemptType={selectedAttemptType}
        setSelectedAttemptType={setSelectedAttemptType}
        l1Page={l1Page}
        setL1Page={setL1Page}
        l2Page={l2Page}
        setL2Page={setL2Page}
        l3Page={l3Page}
        setL3Page={setL3Page}
        ITEMS_PER_PAGE={ITEMS_PER_PAGE}
        getFilteredAttempts={getFilteredAttempts}
        formatDate={formatDate}
      />

      {/* Notifications */}
      {notif && (
        <AppNotification
          message={notif.msg}
          type={notif.type}
          duration={1400}
          onClose={() => setNotif(null)}
        />
      )}
    </div>
  );
}

export default UserManagement;
