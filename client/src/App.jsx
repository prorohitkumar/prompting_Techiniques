import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { useState, useEffect, useContext } from 'react';
import { DarkModeProvider, useDarkMode } from './context/DarkModeContext.jsx';
import { themeColors } from './constant/themeColors.js';
import CustomScroll from './components/ui/CustomScroll.jsx';
import ScrollToTop from "./components/ScrollToTop.jsx";
import Footer from "./components/Footer.jsx";

import Login from './pages/Login.jsx';
import Logout from "./pages/Logout.jsx";
import MCQExam from './pages/assessments/MCQs.jsx';
import MCQResults from "./components/dashboard/user-management/UserDetailsModal/attempt-details/mcq/MCQResults.jsx";
import SubjectiveQuestions from './pages/assessments/SubjectiveQuestions.jsx';
import Home from './pages/Home.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import UserDashboard from './pages/UserDashboard.jsx';
import Game from './pages/assessments/Game.jsx';
import AuthError from "./pages/AuthError.jsx";
import NotFound from './pages/NotFound.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Loader from './components/ui/Loader.jsx';
import AppNotification from './components/ui/AppNotification.jsx';
import { AuthProvider, AuthContext } from './context/AuthContext.jsx';

// Main routing logic
function AppRoutes({ isAdmin, isSuperAdmin, userObj }) {
  const { loading, authError } = useContext(AuthContext);
  const navigate = useNavigate();
  const [adminChecked, setAdminChecked] = useState(false);

  useEffect(() => {
    if (!loading) setAdminChecked(true);
  }, [loading]);

  useEffect(() => {
    if (authError) {
      navigate("/auth-error", { replace: true });
    }
  }, [authError, navigate]);

  if (loading || !adminChecked) {
    return (
      <div className="relative h-screen flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main className="flex flex-col">
        <ScrollToTop />
        <div className="flex-1">
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/logout" element={<Logout />} />
            <Route path="/auth-error" element={<AuthError />} />

            {/* Protected Routes */}
            <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
            <Route path="/mcq" element={<ProtectedRoute><MCQExam userObj={userObj} /></ProtectedRoute>} />
            <Route path="/subjective-questions" element={<ProtectedRoute><SubjectiveQuestions userObj={userObj} /></ProtectedRoute>} />
            <Route path="/game" element={<ProtectedRoute><Game userObj={userObj} /></ProtectedRoute>} />
            <Route path="/mcq/results/:batchId" element={<ProtectedRoute><MCQResults userObj={userObj} /></ProtectedRoute>} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  {adminChecked ? (
                    (isAdmin || isSuperAdmin) ? (
                      <AdminDashboard userObj={userObj} isAdmin={isAdmin} isSuperAdmin={isSuperAdmin} />
                    ) : userObj ? (
                      <UserDashboard userObj={userObj} />
                    ) : (
                      <AppNotification
                        message="You are not authorized to access this page."
                        type="error"
                        duration={2200}
                      />
                    )
                  ) : (
                    <div className="p-10 h-[85vh] flex items-center justify-center">
                      <Loader />
                    </div>
                  )}
                </ProtectedRoute>
              }
            />
            {/* 404 Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>

        <CustomScroll />
      </main>
      <Footer />
    </>
  );
}

// Wrapper to apply dark mode and auth logic
function AppWrapper() {
  const { darkMode } = useDarkMode();
  const { user } = useContext(AuthContext);

  const [role, setRole] = useState("user");
  const [userObj, setUserObj] = useState({});

  useEffect(() => {
    if (user) {
      const userRole = typeof user.role === 'string' ? user.role.toLowerCase() : '';

      if (userRole === "5up3radm1n") setRole("superadmin");
      else if (userRole === "admin") setRole("admin");
      else setRole("user");

      setUserObj(user);
    } else {
      setRole("user");
      setUserObj({});
    }
  }, [user]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (darkMode) {
        document.body.classList.add('dark');
      } else {
        document.body.classList.remove('dark');
      }
    }
  }, [darkMode]);

  const bgMain = themeColors.bgMain[darkMode ? 'dark' : 'light'];
  const isAdmin = role === "admin";
  const isSuperAdmin = role === "superadmin";

  return (
    <div className={`min-h-full overflow-x-clip ${bgMain}`}>
      <Router basename="/ptc">
        <AppRoutes
          isAdmin={isAdmin}
          isSuperAdmin={isSuperAdmin}
          userObj={userObj}
        />
      </Router>
    </div>
  );
}

// App entry with providers
function App() {
  // Retrieve darkMode from localStorage only once on app load
  let initialDarkMode = true;
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('darkMode');
    if (stored !== null) initialDarkMode = stored === 'true';
  }

  return (
    <DarkModeProvider initialDarkMode={initialDarkMode}>
      <AuthProvider>
        <AppWrapper />
      </AuthProvider>
    </DarkModeProvider>
  );
}

export default App;
