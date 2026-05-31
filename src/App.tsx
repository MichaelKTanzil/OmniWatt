import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ErrorBoundary from './components/ErrorBoundary';
import DashboardLayout from './layouts/DashboardLayout';
import DevicesLayout from './layouts/DevicesLayout';

const LandingPage = React.lazy(() => import('./pages/LandingPage'));
const AuthPage = React.lazy(() => import('./pages/AuthPage'));
const DashboardHome = React.lazy(() => import('./pages/DashboardHome'));
const DevicesList = React.lazy(() => import('./pages/DevicesList'));
const AddDevice = React.lazy(() => import('./pages/AddDevice'));
const Billing = React.lazy(() => import('./pages/Billing'));
const Payment = React.lazy(() => import('./pages/Payment'));
const Profile = React.lazy(() => import('./pages/Profile'));

function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-slate-800 dark:text-slate-100">404</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2">Page not found</p>
      </div>
    </div>
  );
}

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user) return <Navigate to="/dashboard" />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
            <ErrorBoundary>
              <Suspense fallback={<div className="min-h-screen flex items-center justify-center dark:bg-slate-950 dark:text-white">Loading...</div>}>
                <Routes>
                  <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
                  <Route path="/login" element={<PublicRoute><AuthPage mode="login" /></PublicRoute>} />
                  <Route path="/signup" element={<PublicRoute><AuthPage mode="signup" /></PublicRoute>} />
                  
                  <Route path="/" element={<PrivateRoute><DashboardLayout /></PrivateRoute>}>
                    <Route path="dashboard" element={<DashboardHome />} />
                    <Route path="devices" element={<DevicesLayout />}>
                      <Route index element={<DevicesList />} />
                      <Route path="add" element={<AddDevice />} />
                    </Route>
                    <Route path="billing" element={<Billing />} />
                    <Route path="payment" element={<Payment />} />
                    <Route path="profile" element={<Profile />} />
                  </Route>
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}
