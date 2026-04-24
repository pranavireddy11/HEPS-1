import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { useAuth } from './hooks/useAuth';

const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));

const CaregiverDashboard = lazy(() => import('./pages/caregiver/Dashboard'));
const ChildProfiles = lazy(() => import('./pages/caregiver/ChildProfiles'));
const MealLogging = lazy(() => import('./pages/caregiver/MealLogging'));
const MealPlans = lazy(() => import('./pages/caregiver/MealPlans'));
const CaregiverAnalytics = lazy(() => import('./pages/caregiver/Analytics'));
const CaregiverAppointments = lazy(() => import('./pages/caregiver/Appointments'));

const PedDashboard = lazy(() => import('./pages/pediatrician/Dashboard'));
const PedPatientProfiles = lazy(() => import('./pages/pediatrician/PatientProfiles'));
const PedNutritionMonitor = lazy(() => import('./pages/pediatrician/NutritionMonitor'));
const PedAppointments = lazy(() => import('./pages/pediatrician/Appointments'));
const PedAnalytics = lazy(() => import('./pages/pediatrician/Analytics'));

const Messages = lazy(() => import('./pages/shared/Messages'));
const PediatricianDirectory = lazy(() => import('./pages/caregiver/PediatricianDirectory'));
const Profile = lazy(() => import('./pages/shared/Profile'));
const ComingSoon = lazy(() => import('./pages/shared/ComingSoon'));

const CaregiverHealthInsights = lazy(() => import('./pages/caregiver/HealthInsights'));
const PediatricianHealthInsights = lazy(() => import('./pages/pediatrician/HealthInsights'));

const AppShellLoader = () => (
  <div className="status-screen">
    <div className="status-card">
      <h2>Opening HEPS</h2>
      <p>Loading the next screen...</p>
    </div>
  </div>
);

const RootRedirect = () => {
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated && user?.role) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }

  return <Navigate to="/login" replace />;
};

const App = () => {
  return (
    <Router>
      <Suspense fallback={<AppShellLoader />}>
        <div className="app-container">
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/caregiver/dashboard"
              element={<ProtectedRoute allowedRole="caregiver"><CaregiverDashboard /></ProtectedRoute>}
            />
            <Route
              path="/caregiver/children"
              element={<ProtectedRoute allowedRole="caregiver"><ChildProfiles /></ProtectedRoute>}
            />
            <Route
              path="/caregiver/meal-logging"
              element={<ProtectedRoute allowedRole="caregiver"><MealLogging /></ProtectedRoute>}
            />
            <Route
              path="/caregiver/meal-plans"
              element={<ProtectedRoute allowedRole="caregiver"><MealPlans /></ProtectedRoute>}
            />
            <Route
              path="/caregiver/analytics"
              element={<ProtectedRoute allowedRole="caregiver"><CaregiverAnalytics /></ProtectedRoute>}
            />
            <Route
              path="/caregiver/appointments"
              element={<ProtectedRoute allowedRole="caregiver"><CaregiverAppointments /></ProtectedRoute>}
            />
            <Route
              path="/caregiver/notifications"
              element={<ProtectedRoute allowedRole="caregiver"><ComingSoon title="Caregiver Notifications" description="Alerts and reminders will appear here once notification workflows are connected." /></ProtectedRoute>}
            />
            <Route
              path="/caregiver/directory"
              element={<ProtectedRoute allowedRole="caregiver"><PediatricianDirectory /></ProtectedRoute>}
            />
            <Route
              path="/caregiver/messages"
              element={<ProtectedRoute allowedRole="caregiver"><Messages /></ProtectedRoute>}
            />
            <Route
              path="/caregiver/profile"
              element={<ProtectedRoute allowedRole="caregiver"><Profile /></ProtectedRoute>}
            />
            <Route
              path="/caregiver/health-insights"
              element={<ProtectedRoute allowedRole="caregiver"><CaregiverHealthInsights /></ProtectedRoute>}
            />
            <Route
              path="/pediatrician/dashboard"
              element={<ProtectedRoute allowedRole="pediatrician"><PedDashboard /></ProtectedRoute>}
            />
            <Route
              path="/pediatrician/patients"
              element={<ProtectedRoute allowedRole="pediatrician"><PedPatientProfiles /></ProtectedRoute>}
            />
            <Route
              path="/pediatrician/nutrition"
              element={<ProtectedRoute allowedRole="pediatrician"><PedNutritionMonitor /></ProtectedRoute>}
            />
            <Route
              path="/pediatrician/appointments"
              element={<ProtectedRoute allowedRole="pediatrician"><PedAppointments /></ProtectedRoute>}
            />
            <Route
              path="/pediatrician/analytics"
              element={<ProtectedRoute allowedRole="pediatrician"><PedAnalytics /></ProtectedRoute>}
            />
            <Route
              path="/pediatrician/notifications"
              element={<ProtectedRoute allowedRole="pediatrician"><ComingSoon title="Pediatrician Notifications" description="Clinical reminders and patient alerts will appear here when notification feeds are added." /></ProtectedRoute>}
            />
            <Route
              path="/pediatrician/messages"
              element={<ProtectedRoute allowedRole="pediatrician"><Messages /></ProtectedRoute>}
            />
            <Route
              path="/pediatrician/profile"
              element={<ProtectedRoute allowedRole="pediatrician"><Profile /></ProtectedRoute>}
            />
            <Route
              path="/pediatrician/health-insights"
              element={<ProtectedRoute allowedRole="pediatrician"><PediatricianHealthInsights /></ProtectedRoute>}
            />
            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </div>
      </Suspense>
    </Router>
  );
};

export default App;
