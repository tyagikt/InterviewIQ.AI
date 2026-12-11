import React, { useCallback, useEffect, useState } from "react";
import { BsSearch, BsEye, BsTrash, BsX } from "react-icons/bs";
import adminAxios from "../../utils/adminAxios";

function AdminUsers({ darkMode, onInspectUserInterviews }) {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedUser, setSelectedUser] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionBusyId, setActionBusyId] = useState(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);

  const fetchUsers = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const res = await adminAxios.get("/api/admin/users", {
        params: { search, status: statusFilter, page, limit: 15 },
      });
      setUsers(res.data.users || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleViewUser = async (userId) => {
    setDetailLoading(true);
    setSelectedUser({ loading: true });
    try {
      const res = await adminAxios.get(`/api/admin/users/${userId}`);
      setSelectedUser(res.data);
    } catch (err) {
      setSelectedUser(null);
      setError(err.response?.data?.message || "Failed to load user details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = async (user) => {
    setActionBusyId(user._id);
    setError("");
    try {
      const res = await adminAxios.patch(`/api/admin/users/${user._id}/status`, {
        isActive: !user.isActive,
      });
      setUsers((prev) =>
        prev.map((u) =>
          u._id === user._id ? { ...u, isActive: res.data.user.isActive } : u
        )
      );
      if (selectedUser?.user?._id === user._id) {
        setSelectedUser((prev) => ({
          ...prev,
          user: { ...prev.user, isActive: res.data.user.isActive },
        }));
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update user status."
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteUser = async () => {
    if (!confirmDeleteUser) return;
    setActionBusyId(confirmDeleteUser._id);
    setError("");
    try {
      await adminAxios.delete(`/api/admin/users/${confirmDeleteUser._id}`);
      setConfirmDeleteUser(null);
      if (selectedUser?.user?._id === confirmDeleteUser._id) {
        setSelectedUser(null);
      }
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete user.");
    } finally {
      setActionBusyId(null);
    }
  };

  const surface = darkMode
    ? "bg-slate-900 border-slate-800"
    : "bg-white border-gray-200";
  const inputSurface = darkMode
    ? "bg-slate-800 border-slate-700 text-white placeholder-slate-400"
    : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400";
  const muted = darkMode ? "text-slate-400" : "text-gray-500";

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between ${surface}`}>
        <div className="relative flex-1 max-w-md">
          <BsSearch className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`} />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by name or email..."
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-emerald-500 ${inputSurface}`}
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className={`px-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-emerald-500 ${inputSurface}`}
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Deactivated</option>
          </select>

          <span className={`text-xs font-medium whitespace-nowrap ${muted}`}>
            {pagination.total} users
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-500">
          {error}
        </div>
      )}

      {/* Table */}
      <div className={`rounded-2xl border overflow-hidden shadow-xs ${surface}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead
              className={`border-b text-xs uppercase ${
                darkMode
                  ? "bg-slate-800/60 border-slate-800 text-slate-400"
                  : "bg-gray-50 border-gray-200 text-gray-500"
              }`}
            >
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Interviews</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Registered</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-inherit">
              {loading ? (
                <tr>
                  <td colSpan={5} className={`px-5 py-10 text-center ${muted}`}>
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className={`px-5 py-10 text-center ${muted}`}>
                    No users match your filters.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u._id}
                    className={
                      darkMode ? "hover:bg-slate-800/40" : "hover:bg-gray-50"
                    }
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold">{u.name}</p>
                      <p className={`text-xs ${muted}`}>{u.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-medium">{u.totalInterviews}</span>
                      <span className={`text-xs ml-1 ${muted}`}>
                        ({u.completedInterviews} done)
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          u.isActive
                            ? "bg-emerald-500/15 text-emerald-600"
                            : "bg-red-500/15 text-red-500"
                        }`}
                      >
                        {u.isActive ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className={`px-5 py-4 text-xs ${muted}`}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleViewUser(u._id)}
                          title="View Details"
                          className={`p-2 rounded-lg border cursor-pointer ${
                            darkMode
                              ? "border-slate-700 hover:bg-slate-800"
                              : "border-gray-200 hover:bg-gray-100"
                          }`}
                        >
                          <BsEye size={15} />
                        </button>
                        <button
                          disabled={actionBusyId === u._id}
                          onClick={() => handleToggleStatus(u)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                            u.isActive
                              ? "bg-amber-500/15 text-amber-600 hover:bg-amber-500/25"
                              : "bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25"
                          }`}
                        >
                          {u.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          disabled={actionBusyId === u._id}
                          onClick={() => setConfirmDeleteUser(u)}
                          title="Delete User"
                          className="p-2 rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer disabled:opacity-50"
                        >
                          <BsTrash size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-inherit text-xs">
            <span className={muted}>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-inherit disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-inherit disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div
            className={`w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl border p-6 shadow-2xl ${surface}`}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold">User Profile & History</h3>
              <button
                onClick={() => setSelectedUser(null)}
                className="p-2 rounded-lg hover:bg-gray-500/10 cursor-pointer"
              >
                <BsX size={22} />
              </button>
            </div>

            {detailLoading || selectedUser.loading ? (
              <p className={`py-10 text-center text-sm ${muted}`}>
                Loading user details...
              </p>
            ) : (
              <div className="space-y-6">
                <div
                  className={`p-4 rounded-2xl border grid sm:grid-cols-2 gap-3 text-sm ${
                    darkMode
                      ? "bg-slate-800/50 border-slate-800"
                      : "bg-gray-50 border-gray-200"
                  }`}
                >
                  <div>
                    <p className={`text-xs ${muted}`}>Name</p>
                    <p className="font-semibold">{selectedUser.user?.name}</p>
                  </div>
                  <div>
                    <p className={`text-xs ${muted}`}>Email</p>
                    <p className="font-semibold break-all">
                      {selectedUser.user?.email}
                    </p>
                  </div>
                  <div>
                    <p className={`text-xs ${muted}`}>Status</p>
                    <p className="font-semibold">
                      {selectedUser.user?.isActive ? "Active" : "Deactivated"}
                    </p>
                  </div>
                  <div>
                    <p className={`text-xs ${muted}`}>Joined</p>
                    <p className="font-semibold">
                      {new Date(
                        selectedUser.user?.createdAt
                      ).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-sm">
                      Interview History ({selectedUser.interviews?.length || 0})
                    </h4>
                    {selectedUser.interviews?.length > 0 && (
                      <button
                        onClick={() => {
                          const target = selectedUser.user;
                          setSelectedUser(null);
                          onInspectUserInterviews(target);
                        }}
                        className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
                      >
                        Filter in Interviews Tab
                      </button>
                    )}
                  </div>

                  {selectedUser.interviews?.length === 0 ? (
                    <p className={`text-xs py-4 ${muted}`}>
                      No interviews conducted by this user.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {selectedUser.interviews.map((iv) => (
                        <div
                          key={iv._id}
                          className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                            darkMode
                              ? "border-slate-800 bg-slate-800/40"
                              : "border-gray-200 bg-white"
                          }`}
                        >
                          <div>
                            <p className="font-semibold text-sm">{iv.role}</p>
                            <p className={muted}>
                              {iv.experience} • {iv.mode} •{" "}
                              {new Date(iv.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-emerald-600 text-sm">
                              {Number(iv.finalScore || 0).toFixed(1)}/10
                            </p>
                            <p className={muted}>{iv.status}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${surface}`}>
            <h3 className="text-lg font-bold mb-2">Delete User Account?</h3>
            <p className={`text-sm mb-6 ${muted}`}>
              This permanently removes{" "}
              <span className="font-semibold text-red-500">
                {confirmDeleteUser.email}
              </span>{" "}
              and all associated interviews.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDeleteUser(null)}
                className="px-4 py-2 rounded-xl border border-inherit text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={actionBusyId === confirmDeleteUser._id}
                onClick={handleDeleteUser}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {actionBusyId === confirmDeleteUser._id
                  ? "Deleting..."
                  : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminUsers;
