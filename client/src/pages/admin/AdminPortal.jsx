import React, { useEffect, useState } from "react";
import adminAxios, {
  clearAdminCsrfToken,
  setAdminCsrfToken,
} from "../../utils/adminAxios";
import AdminLogin from "../../components/admin/AdminLogin";
import AdminLayout from "../../components/admin/AdminLayout";
import AdminDashboard from "../../components/admin/AdminDashboard";
import AdminUsers from "../../components/admin/AdminUsers";
import AdminInterviews from "../../components/admin/AdminInterviews";

function AdminPortal() {
  const [admin, setAdmin] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [interviewUserFilter, setInterviewUserFilter] = useState(null);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("interviewiq_admin_theme") === "dark";
  });

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem("interviewiq_admin_theme", next ? "dark" : "light");
      return next;
    });
  };

  useEffect(() => {
    const verifySession = async () => {
      try {
        const res = await adminAxios.get("/api/admin/me");
        setAdminCsrfToken(res.data?.csrfToken);
        setAdmin(res.data.admin);
      } catch {
        clearAdminCsrfToken();
        setAdmin(null);
      } finally {
        setCheckingAuth(false);
      }
    };

    verifySession();
  }, []);

  const handleLogout = async () => {
    try {
      await adminAxios.post("/api/admin/logout");
    } catch {
      // Clear local state regardless
    } finally {
      clearAdminCsrfToken();
      setAdmin(null);
      setActiveTab("overview");
      setInterviewUserFilter(null);
    }
  };

  if (checkingAuth) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${
          darkMode ? "bg-slate-950 text-slate-300" : "bg-[#f3f3f3] text-gray-600"
        }`}
      >
        Verifying admin session...
      </div>
    );
  }

  if (!admin) {
    return (
      <AdminLogin
        onSuccess={(loggedInAdmin) => setAdmin(loggedInAdmin)}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return (
    <AdminLayout
      admin={admin}
      activeTab={activeTab}
      onSelectTab={(tab) => setActiveTab(tab)}
      darkMode={darkMode}
      onToggleTheme={toggleTheme}
      onLogout={handleLogout}
    >
      {activeTab === "overview" && (
        <AdminDashboard
          darkMode={darkMode}
          onNavigateTab={(tab) => setActiveTab(tab)}
        />
      )}
      {activeTab === "users" && (
        <AdminUsers
          darkMode={darkMode}
          onInspectUserInterviews={(user) => {
            setInterviewUserFilter(user);
            setActiveTab("interviews");
          }}
        />
      )}
      {activeTab === "interviews" && (
        <AdminInterviews
          darkMode={darkMode}
          initialUserFilter={interviewUserFilter}
          onClearUserFilter={() => setInterviewUserFilter(null)}
        />
      )}
    </AdminLayout>
  );
}

export default AdminPortal;
