import React, { Suspense, lazy, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import axios, { API_BASE_URL } from "./utils/axios";
import { useDispatch, useSelector } from "react-redux";
import { setAuthLoading, setUserData } from "./redux/userSlice";

const InterviewPage = lazy(() => import("./pages/InterviewPage"));
const InterviewHistory = lazy(() => import("./pages/InterviewHistory"));
const InterviewReport = lazy(() => import("./pages/InterviewReport"));
const AdminPortal = lazy(() => import("./pages/admin/AdminPortal"));

export const ServerUrl = API_BASE_URL;

function PageLoader({ text = "Loading..." }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f3f3f3]">
      <p className="text-gray-500 text-lg">{text}</p>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { userData, authLoading } = useSelector((state) => state.user);

  if (authLoading) {
    return <PageLoader text="Checking session..." />;
  }

  if (!userData) {
    return <Navigate to="/auth" replace />;
  }

  return children;
}

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    const getUser = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        dispatch(setUserData(null));
        return;
      }

      dispatch(setAuthLoading(true));
      try {
        const result = await axios.get("/api/user/current-user");
        dispatch(setUserData(result.data));
      } catch {
        localStorage.removeItem("token");
        dispatch(setUserData(null));
      }
    };

    getUser();
  }, [dispatch]);

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/auth" element={<Auth />} />
        <Route
          path="/interview"
          element={
            <ProtectedRoute>
              <InterviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <InterviewHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/report/:id"
          element={
            <ProtectedRoute>
              <InterviewReport />
            </ProtectedRoute>
          }
        />
        <Route path="/admin/*" element={<AdminPortal />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
