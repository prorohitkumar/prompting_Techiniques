import { useState, useMemo } from "react";
import Shimmer from "../../ui/Shimmer";
import { Eye, Search, FileText, ChevronUp, ChevronDown } from "lucide-react";

function UserTable({
  loading,
  usersPerPage,
  indexOfFirstUser,
  currentUsers,
  darkMode,
  viewDetails,
  themeColors,
  isSuperAdmin,
  onGenerateReport,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [generatingReportFor, setGeneratingReportFor] = useState(null);
  const [sortField, setSortField] = useState("username");
  const [sortOrder, setSortOrder] = useState("asc");
  // Filter users by name
  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return currentUsers;
    const q = searchQuery.toLowerCase();
    return currentUsers.filter(
      (u) =>
        u.username?.toLowerCase().includes(q) ||
        u.department_name?.toLowerCase().includes(q)
    );
  }, [searchQuery, currentUsers]);

  // Sort filtered users
  const sortedUsers = useMemo(() => {
    const sorted = [...filteredUsers];
    sorted.sort((a, b) => {
      let aVal, bVal;

      if (sortField === "username") {
        aVal = a.username?.toLowerCase() || "";
        bVal = b.username?.toLowerCase() || "";
      } else if (sortField === "department") {
        aVal = a.department_name?.toLowerCase() || "";
        bVal = b.department_name?.toLowerCase() || "";
      } else if (sortField === "tokens") {
        aVal = Array.isArray(a.token_logs)
          ? a.token_logs.reduce((sum, t) => sum + (t.totalTokens || 0), 0)
          : 0;
        bVal = Array.isArray(b.token_logs)
          ? b.token_logs.reduce((sum, t) => sum + (t.totalTokens || 0), 0)
          : 0;
      } else if (sortField === "role") {
        aVal = a.role?.toLowerCase() || "";
        bVal = b.role?.toLowerCase() || "";
      }

      if (typeof aVal === "string") {
        return sortOrder === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      } else {
        return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
      }
    });
    return sorted;
  }, [filteredUsers, sortField, sortOrder]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  return (
    <div className="overflow-x-auto w-full">
      {/* Search + Count */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-md border w-full sm:w-auto ${darkMode ? "border-gray-700 bg-[#1f2630]" : "border-gray-300 bg-white"
            }`}
        >
          <Search
            size={16}
            className={darkMode ? "text-gray-400" : "text-gray-600"}
          />
          <input
            type="text"
            placeholder="Search by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`bg-transparent focus:outline-none text-sm w-full sm:w-72 ${darkMode ? "text-gray-200 placeholder-gray-500" : "text-gray-800"
              }`}
          />
        </div>

        {!loading && (
          <span
            className={`text-xs sm:text-sm text-center sm:text-right ${darkMode ? "text-gray-400" : "text-gray-600"
              }`}
          >
            Showing <strong>{filteredUsers.length}</strong> of{" "}
            <strong>{currentUsers.length}</strong> users
          </span>
        )}
      </div>

      {/* TABLE (Desktop) */}
      <table className="min-w-full text-sm md:table hidden">
        <thead>
          <tr
            className={`text-${darkMode ? "white" : "gray-800"} text-xs uppercase tracking-wider border-b ${darkMode ? "border-gray-700" : "border-gray-500"
              }`}
          >
            <th className="px-4 py-3 text-left">#</th>
            <th className="px-4 py-3 text-left cursor-pointer hover:bg-opacity-50" onClick={() => handleSort("username")}>
              <div className="flex items-center gap-2">
                User
                <span className={sortField === "username" ? "opacity-100" : "opacity-40"}>
                  {sortOrder === "asc" || sortField !== "username" ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </span>
              </div>
            </th>
            <th className="px-4 py-3 text-left cursor-pointer hover:bg-opacity-50" onClick={() => handleSort("department")}>
              <div className="flex items-center gap-2">
                Department
                <span className={sortField === "department" ? "opacity-100" : "opacity-40"}>
                  {sortField === "department" && sortOrder === "desc" ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                </span>
              </div>
            </th>
            <th className="px-4 py-3 text-center cursor-pointer hover:bg-opacity-50" onClick={() => handleSort("tokens")}>
              <div className="flex items-center justify-center gap-2">
                Tokens Used <span className="text-gray-400 !text-[9px]">(input + output)</span>
                <span className={sortField === "tokens" ? "opacity-100" : "opacity-40"}>
                  {sortField === "tokens" && sortOrder === "desc" ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                </span>
              </div>
            </th>
            <th className="px-4 py-3 text-center cursor-pointer hover:bg-opacity-50" onClick={() => handleSort("role")}>
              <div className="flex items-center justify-center gap-2">
                Role
                <span className={sortField === "role" ? "opacity-100" : "opacity-40"}>
                  {sortField === "role" && sortOrder === "desc" ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                </span>
              </div>
            </th>
            <th className="px-4 py-3 text-center">Actions</th>
          </tr>
        </thead>

        <tbody className={`divide-y ${darkMode ? "divide-gray-800" : "divide-gray-300"}`}>
          {loading
            ? [...Array(usersPerPage)].map((_, i) => (
              <tr key={i}>
                <td className="px-4 py-3">
                  <Shimmer className="w-8 h-4" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Shimmer className="w-8 h-8 rounded-full" />
                    <Shimmer className="w-20 h-5" />
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Shimmer className="w-32 h-5" />
                </td>
                <td className="px-4 py-3 text-center">
                  <Shimmer className="w-24 h-7 mx-auto rounded-full" />
                </td>
                <td className="px-4 py-3 text-center">
                  <div className="flex justify-center gap-2 flex-wrap">
                    <Shimmer className="w-[90px] h-8 rounded-md" />
                    <Shimmer className="w-[110px] h-8 rounded-md" />
                    <Shimmer className="w-[70px] h-8 rounded-md" />
                  </div>
                </td>
              </tr>
            ))
            : sortedUsers.map((u, i) => {

              const totalInputTokens = Array.isArray(u.token_logs)
                ? u.token_logs.reduce((sum, t) => sum + (t.totalTokens || 0), 0)
                : 0;

              const isAdmin =
                u?.role === "admin" || u?.role === "5up3radm1n";

              return (
                <tr
                  key={u._id}
                  className={
                    themeColors.tableRowHover[darkMode ? "dark" : "light"]
                  }
                >
                  <td className={`px-4 py-3 ${themeColors.tableText[darkMode ? "dark" : "light"]}`}>
                    {indexOfFirstUser + i + 1}
                  </td>

                  <td className={`px-4 py-3 ${themeColors.tableText[darkMode ? "dark" : "light"]}`}>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 flex items-center justify-center rounded-full font-semibold text-white text-sm"
                        style={{
                          backgroundColor: `hsl(${(u.username.charCodeAt(0) * 47) % 360
                            },70%,50%)`,
                        }}
                      >
                        {u.username?.substring(0, 2)}
                      </div>
                      <span className="font-medium">{u.username}</span>
                    </div>
                  </td>

                  <td
                    className={`px-4 py-3 truncate max-w-[220px] ${themeColors.tableText[darkMode ? "dark" : "light"]}`}
                  >
                    {u.department_name}
                  </td>

                  {/* TOKEN USAGE CELL */}
                  <td
                    className={`px-4 py-3 font-semibold text-center ${darkMode ? "text-purple-300" : "text-purple-700"}`}
                  >
                    {totalInputTokens.toLocaleString()}
                  </td>

                  <td className="px-4 py-3 text-center">
                    <span
                      className={`px-3 py-1 text-xs rounded-full font-semibold ${isAdmin
                        ? darkMode
                          ? "bg-emerald-900 text-emerald-400"
                          : "bg-emerald-200 text-emerald-700 border border-emerald-200"
                        : darkMode
                          ? "bg-yellow-900 text-yellow-400"
                          : "bg-yellow-200 text-yellow-700 border border-yellow-200"
                        }`}
                    >
                      {u.role === "5up3radm1n"
                        ? "SUPERADMIN"
                        : u.role || "user"}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center gap-2 flex-wrap">
                      <button
                        onClick={() => viewDetails(u._id)}
                        className={`text-xs cursor-pointer font-semibold px-4 py-1 rounded-md transition flex items-center gap-1 ${darkMode
                          ? "bg-blue-600 hover:bg-blue-700 text-gray-200"
                          : "bg-blue-200 hover:bg-blue-300 text-blue-800 border border-blue-300"
                          }`}
                      >
                        <Eye size={14} /> Details
                      </button>
                      {isSuperAdmin && (
                        <button
                          onClick={() => {
                            setGeneratingReportFor(u._id);
                            onGenerateReport(u._id);
                          }}
                          disabled={generatingReportFor === u._id}
                          className={`text-xs cursor-pointer font-semibold px-4 py-1 rounded-md transition flex items-center gap-1 ${generatingReportFor === u._id
                            ? darkMode
                              ? "bg-gray-600 text-gray-400 cursor-not-allowed"
                              : "bg-gray-300 text-gray-600 cursor-not-allowed border border-gray-300"
                            : darkMode
                              ? "bg-purple-600 hover:bg-purple-700 text-gray-200"
                              : "bg-purple-200 hover:bg-purple-300 text-purple-800 border border-purple-300"
                            }`}
                        >
                          <FileText size={14} /> {generatingReportFor === u._id ? "Generating..." : "Report"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
        </tbody>
      </table>

      {/* MOBILE TABLE */}
      <div className="md:hidden flex flex-col gap-4 w-full">
        {loading
          ? [...Array(usersPerPage)].map((_, i) => (
            <div key={i} className="rounded-lg border p-4 flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <Shimmer className="w-8 h-8 rounded-full" />
                <Shimmer className="w-20 h-5" />
              </div>
              <Shimmer className="w-32 h-5" />
              <Shimmer className="w-24 h-7 rounded-full" />
            </div>
          ))
          : sortedUsers.map((u, i) => {

            const totalInputTokens = Array.isArray(u.token_logs)
              ? u.token_logs.reduce((sum, t) => sum + (t.totalTokens || 0), 0)
              : 0;

            const isAdmin =
              u?.role === "admin" || u?.role === "5up3radm1n";

            return (
              <div
                key={u._id}
                onClick={() => viewDetails(u._id)}
                className={`rounded-lg border ${darkMode ? "border-gray-700" : "border-gray-200"
                  } p-4 flex flex-col gap-3 transition transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${themeColors.tableRowHover[darkMode ? "dark" : "light"]
                  }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 flex items-center justify-center rounded-full font-semibold text-white text-sm"
                    style={{
                      backgroundColor: `hsl(${(u.username.charCodeAt(0) * 47) % 360
                        },70%,50%)`,
                    }}
                  >
                    {u.username?.substring(0, 2)}
                  </div>
                  <span className="font-medium text-base">{u.username}</span>
                  <span className="ml-auto text-xs text-gray-400">
                    #{indexOfFirstUser + i + 1}
                  </span>
                </div>

                <div
                  className={`truncate text-sm ${darkMode ? "text-gray-300" : "text-gray-700"
                    }`}
                >
                  <span className="font-semibold">Department: </span>
                  {u.department_name}
                </div>

                <div
                  className={`truncate text-sm ${darkMode ? "text-purple-300" : "text-purple-700"
                    }`}
                >
                  <span className="font-semibold">Tokens Used <span className="text-gray-400 !text-[9px]">(input + output) </span>: </span>

                  {totalInputTokens.toLocaleString()}
                </div>

                <span
                  className={`px-3 py-1 text-xs rounded-full font-semibold w-fit ${isAdmin
                    ? darkMode
                      ? "bg-emerald-900 text-emerald-400"
                      : "bg-emerald-200 text-emerald-700"
                    : darkMode
                      ? "bg-yellow-900 text-yellow-400"
                      : "bg-yellow-200 text-yellow-700"
                    }`}
                >
                  {isAdmin ? "Admin" : "User"}
                </span>

                <div className="flex flex-wrap gap-2 mt-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      viewDetails(u._id);
                    }}
                    className={`text-xs font-semibold px-4 py-1 rounded-md transition flex items-center gap-1 ${darkMode
                      ? "bg-blue-600 hover:bg-blue-700 text-gray-200"
                      : "bg-blue-200 hover:bg-blue-300 text-blue-800 border border-blue-300"
                      }`}
                  >
                    <Eye size={14} /> Details
                  </button>
                  {isSuperAdmin && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setGeneratingReportFor(u._id);
                        onGenerateReport(u._id);
                      }}
                      disabled={generatingReportFor === u._id}
                      className={`text-xs font-semibold px-4 py-1 rounded-md transition flex items-center gap-1 ${generatingReportFor === u._id
                        ? darkMode
                          ? "bg-gray-600 text-gray-400 cursor-not-allowed"
                          : "bg-gray-300 text-gray-600 cursor-not-allowed border border-gray-300"
                        : darkMode
                          ? "bg-purple-600 hover:bg-purple-700 text-gray-200"
                          : "bg-purple-200 hover:bg-purple-300 text-purple-800 border border-purple-300"
                        }`}
                    >
                      <FileText size={14} /> {generatingReportFor === u._id ? "Generating..." : "Report"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

export default UserTable;
