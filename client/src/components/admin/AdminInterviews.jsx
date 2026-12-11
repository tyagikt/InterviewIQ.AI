import React, { useCallback, useEffect, useState } from "react";
import { BsSearch, BsEye, BsX, BsBoxArrowUpRight } from "react-icons/bs";
import adminAxios from "../../utils/adminAxios";

function AdminInterviews({ darkMode, initialUserFilter, onClearUserFilter }) {
  const [interviews, setInterviews] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("all");
  const [status, setStatus] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [reportModal, setReportModal] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  const fetchInterviews = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const res = await adminAxios.get("/api/admin/interviews", {
        params: {
          search,
          mode,
          status,
          from: fromDate || undefined,
          to: toDate || undefined,
          userId: initialUserFilter?._id || undefined,
          page,
          limit: 15,
        },
      });
      setInterviews(res.data.interviews || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load interviews.");
    } finally {
      setLoading(false);
    }
  }, [search, mode, status, fromDate, toDate, initialUserFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInterviews();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchInterviews]);

  const handleViewReport = async (interviewId) => {
    setReportLoading(true);
    setReportModal({ loading: true });
    try {
      const res = await adminAxios.get(`/api/admin/interviews/${interviewId}`);
      setReportModal(res.data);
    } catch (err) {
      setReportModal(null);
      setError(
        err.response?.data?.message || "Failed to load interview report."
      );
    } finally {
      setReportLoading(false);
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
      <div className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${surface}`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <BsSearch className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search role, candidate name or email..."
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-emerald-500 ${inputSurface}`}
            />
          </div>

          <select
            value={mode}
            onChange={(e) => {
              setPage(1);
              setMode(e.target.value);
            }}
            className={`px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-emerald-500 ${inputSurface}`}
          >
            <option value="all">All Modes</option>
            <option value="Technical">Technical</option>
            <option value="HR">HR</option>
          </select>

          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className={`px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-emerald-500 ${inputSurface}`}
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="Incompleted">Incomplete</option>
          </select>

          <div className="flex items-center justify-end text-xs font-medium">
            <span className={muted}>{pagination.total} interviews</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs">
            <span className={muted}>From:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setPage(1);
                setFromDate(e.target.value);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs outline-none ${inputSurface}`}
            />
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className={muted}>To:</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setPage(1);
                setToDate(e.target.value);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs outline-none ${inputSurface}`}
            />
          </div>

          {(fromDate || toDate) && (
            <button
              onClick={() => {
                setFromDate("");
                setToDate("");
                setPage(1);
              }}
              className="text-xs text-emerald-600 hover:underline cursor-pointer"
            >
              Clear dates
            </button>
          )}

          {initialUserFilter && (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 text-xs font-semibold">
              User: {initialUserFilter.name}
              <button
                onClick={() => {
                  setPage(1);
                  onClearUserFilter();
                }}
                className="cursor-pointer"
              >
                <BsX size={15} />
              </button>
            </span>
          )}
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
                <th className="px-5 py-3.5">Candidate</th>
                <th className="px-5 py-3.5">Role & Experience</th>
                <th className="px-5 py-3.5">Mode</th>
                <th className="px-5 py-3.5">Score</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5 text-right">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-inherit">
              {loading ? (
                <tr>
                  <td colSpan={7} className={`px-5 py-10 text-center ${muted}`}>
                    Loading interviews...
                  </td>
                </tr>
              ) : interviews.length === 0 ? (
                <tr>
                  <td colSpan={7} className={`px-5 py-10 text-center ${muted}`}>
                    No interviews found for the selected filters.
                  </td>
                </tr>
              ) : (
                interviews.map((item) => (
                  <tr
                    key={item._id}
                    className={
                      darkMode ? "hover:bg-slate-800/40" : "hover:bg-gray-50"
                    }
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold">
                        {item.user?.name || "Deleted User"}
                      </p>
                      <p className={`text-xs ${muted}`}>
                        {item.user?.email || "—"}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium">{item.role}</p>
                      <p className={`text-xs ${muted}`}>{item.experience}</p>
                    </td>
                    <td className="px-5 py-4">{item.mode}</td>
                    <td className="px-5 py-4 font-bold text-emerald-600">
                      {item.finalScore}/10
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          item.status === "completed"
                            ? "bg-emerald-500/15 text-emerald-600"
                            : "bg-amber-500/15 text-amber-600"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className={`px-5 py-4 text-xs ${muted}`}>
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => handleViewReport(item._id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <BsEye size={13} />
                        Inspect
                      </button>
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

      {/* Report Modal */}
      {reportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div
            className={`w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-3xl border p-6 shadow-2xl ${surface}`}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-bold">Interview Report</h3>
                {!reportModal.loading && (
                  <p className={`text-xs ${muted}`}>
                    {reportModal.user?.name} ({reportModal.user?.email}) •{" "}
                    {reportModal.role} • {reportModal.mode}
                  </p>
                )}
              </div>
              <button
                onClick={() => setReportModal(null)}
                className="p-2 rounded-lg hover:bg-gray-500/10 cursor-pointer"
              >
                <BsX size={22} />
              </button>
            </div>

            {reportLoading || reportModal.loading ? (
              <p className={`py-10 text-center text-sm ${muted}`}>
                Loading interview report...
              </p>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: "Final Score", val: `${reportModal.finalScore}/10` },
                    { label: "Confidence", val: `${reportModal.confidence}/10` },
                    {
                      label: "Communication",
                      val: `${reportModal.communication}/10`,
                    },
                    { label: "Correctness", val: `${reportModal.correctness}/10` },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className={`p-3.5 rounded-2xl border text-center ${
                        darkMode
                          ? "bg-slate-800/60 border-slate-800"
                          : "bg-gray-50 border-gray-200"
                      }`}
                    >
                      <p className={`text-[11px] uppercase ${muted}`}>{m.label}</p>
                      <p className="text-lg font-bold text-emerald-600 mt-1">
                        {m.val}
                      </p>
                    </div>
                  ))}
                </div>

                {reportModal.resumeUrl && (
                  <a
                    href={reportModal.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 hover:underline"
                  >
                    Open Uploaded Resume PDF <BsBoxArrowUpRight size={12} />
                  </a>
                )}

                <div className="space-y-3">
                  {(reportModal.questions || []).map((q, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-2xl border space-y-2 ${
                        darkMode
                          ? "bg-slate-800/40 border-slate-800"
                          : "bg-gray-50 border-gray-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold">
                          Q{idx + 1}. {q.question}
                        </p>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-xs font-bold shrink-0">
                          {q.score ?? 0}/10
                        </span>
                      </div>
                      <p className={`text-xs ${muted}`}>
                        <span className="font-semibold">Answer:</span>{" "}
                        {q.answer || "No answer submitted."}
                      </p>
                      <p className="text-xs text-emerald-600">
                        <span className="font-semibold">Feedback:</span>{" "}
                        {q.feedback || "No feedback recorded."}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminInterviews;
