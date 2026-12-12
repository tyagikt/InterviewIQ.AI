import React, { useCallback, useEffect, useState } from "react";
import {
  BsPeople,
  BsPersonCheck,
  BsFileEarmarkText,
  BsCheckCircle,
  BsBarChart,
} from "react-icons/bs";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import adminAxios from "../../utils/adminAxios";
import { usePreferences } from "../../context/PreferencesContext";

function AdminDashboard({ darkMode, onNavigateTab }) {
  const { t, language } = usePreferences();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const res = await adminAxios.get("/api/admin/dashboard");
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || t("admin.dashboardError"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return (
      <div className="py-20 text-center text-sm opacity-70">
        {t("admin.loadingDashboard")}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-6 text-center text-red-500">
        <p className="mb-3">{error}</p>
        <button
          onClick={fetchDashboard}
          className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium cursor-pointer"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentUsers = data?.recentUsers || [];
  const recentInterviews = data?.recentInterviews || [];
  const dailyActivity = data?.dailyActivity || [];
  const modeBreakdown = data?.modeBreakdown || [];

  const completionRate = stats.totalInterviews
    ? Math.round((stats.completedInterviews / stats.totalInterviews) * 100)
    : 0;

  const cards = [
    {
      label: t("admin.totalUsers"),
      value: stats.totalUsers || 0,
      sub: t("admin.registeredAccounts"),
      icon: BsPeople,
      accent: "text-emerald-600 bg-emerald-500/10",
    },
    {
      label: t("admin.activeUsers"),
      value: stats.activeUsers || 0,
      sub: t("admin.currentlyEnabled"),
      icon: BsPersonCheck,
      accent: "text-blue-600 bg-blue-500/10",
    },
    {
      label: t("admin.totalInterviews"),
      value: stats.totalInterviews || 0,
      sub: t("admin.allSessions"),
      icon: BsFileEarmarkText,
      accent: "text-indigo-600 bg-indigo-500/10",
    },
    {
      label: t("admin.completedInterviews"),
      value: stats.completedInterviews || 0,
      sub: t("admin.completionRate", { rate: completionRate }),
      icon: BsCheckCircle,
      accent: "text-teal-600 bg-teal-500/10",
    },
    {
      label: t("admin.averageScore"),
      value: `${stats.averageScore || 0}/10`,
      sub: t("admin.acrossCompleted"),
      icon: BsBarChart,
      accent: "text-amber-600 bg-amber-500/10",
    },
  ];

  const cardSurface = darkMode
    ? "bg-slate-900 border-slate-800"
    : "bg-white border-gray-200";
  const mutedText = darkMode ? "text-slate-400" : "text-gray-500";
  const axisColor = darkMode ? "#94a3b8" : "#64748b";
  const gridColor = darkMode ? "#1e293b" : "#e5e7eb";

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border p-5 shadow-xs ${cardSurface}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`text-xs font-semibold uppercase ${mutedText}`}>
                  {card.label}
                </span>
                <div className={`p-2 rounded-xl ${card.accent}`}>
                  <Icon size={17} />
                </div>
              </div>
              <p className="text-2xl font-bold">{card.value}</p>
              <p className={`text-xs mt-1 ${mutedText}`}>{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`rounded-2xl border p-5 sm:p-6 shadow-xs ${cardSurface}`}>
          <h2 className="text-base font-semibold mb-4">
            {t("admin.activity7d")}
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="date" stroke={axisColor} fontSize={12} />
                <YAxis allowDecimals={false} stroke={axisColor} fontSize={12} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="interviews"
                  name={t("admin.totalInterviews")}
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.2}
                  strokeWidth={2.5}
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name={t("admin.completed")}
                  stroke="#0284c7"
                  fill="#0284c7"
                  fillOpacity={0.15}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`rounded-2xl border p-5 sm:p-6 shadow-xs ${cardSurface}`}>
          <h2 className="text-base font-semibold mb-4">
            {t("admin.modesBreakdown")}
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modeBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="mode" stroke={axisColor} fontSize={12} />
                <YAxis allowDecimals={false} stroke={axisColor} fontSize={12} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name={t("admin.colInterviews")}
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`rounded-2xl border p-5 sm:p-6 shadow-xs ${cardSurface}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">
              {t("admin.recentRegistrations")}
            </h2>
            <button
              onClick={() => onNavigateTab("users")}
              className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
            >
              {t("admin.viewAll")}
            </button>
          </div>

          {recentUsers.length === 0 ? (
            <p className={`text-sm py-6 text-center ${mutedText}`}>
              {t("admin.noUsersYet")}
            </p>
          ) : (
            <div className="space-y-3">
              {recentUsers.map((u) => (
                <div
                  key={u._id}
                  className={`flex items-center justify-between p-3 rounded-xl border ${
                    darkMode
                      ? "border-slate-800 bg-slate-800/40"
                      : "border-gray-100 bg-gray-50"
                  }`}
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-sm font-semibold truncate">{u.name}</p>
                    <p className={`text-xs truncate ${mutedText}`}>{u.email}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        u.isActive !== false
                          ? "bg-emerald-500/15 text-emerald-600"
                          : "bg-red-500/15 text-red-500"
                      }`}
                    >
                      {u.isActive !== false
                        ? t("admin.active")
                        : t("admin.inactive")}
                    </span>
                    <p className={`text-[11px] mt-1 ${mutedText}`}>
                      {new Date(u.createdAt).toLocaleDateString(
                        language === "hi" ? "hi-IN" : "en-US"
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`rounded-2xl border p-5 sm:p-6 shadow-xs ${cardSurface}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">
              {t("admin.recentActivity")}
            </h2>
            <button
              onClick={() => onNavigateTab("interviews")}
              className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
            >
              {t("admin.viewAll")}
            </button>
          </div>

          {recentInterviews.length === 0 ? (
            <p className={`text-sm py-6 text-center ${mutedText}`}>
              {t("admin.noInterviewsYet")}
            </p>
          ) : (
            <div className="space-y-3">
              {recentInterviews.map((item) => (
                <div
                  key={item._id}
                  className={`flex items-center justify-between p-3 rounded-xl border ${
                    darkMode
                      ? "border-slate-800 bg-slate-800/40"
                      : "border-gray-100 bg-gray-50"
                  }`}
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-sm font-semibold truncate">
                      {item.role}
                    </p>
                    <p className={`text-xs truncate ${mutedText}`}>
                      {item.userId?.name || t("admin.deletedUser")} • {item.mode}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-emerald-600">
                      {Number(item.finalScore || 0).toFixed(1)}/10
                    </p>
                    <p className={`text-[11px] ${mutedText}`}>
                      {item.status === "completed"
                        ? t("admin.completed")
                        : t("admin.incomplete")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
