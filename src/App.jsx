import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { FontSizeProvider } from '@/lib/fontSizeContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import Home, { MapPage, ActivityPage, SettingsPage, AccountPage } from './pages/Home';
import ChildJoin from './pages/ChildJoin';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import TimestampDebug from './pages/TimestampDebug';
// Add page imports here

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-slate-700 border-t-teal-400 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      const isAlreadyOnAuth = ['/login', '/register', '/forgot-password', '/reset-password'].some(p => window.location.pathname.startsWith(p));
      if (!isAlreadyOnAuth) {
        navigateToLogin();
        return null;
      }
    }
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route path="/test-child" element={<Navigate to="/home/map" replace />} />
        <Route path="/child-activity" element={<Navigate to="/home/activity" replace />} />
        <Route path="/join" element={<ChildJoin />} />
        <Route element={<Home />}>
          <Route path="/home" element={<Navigate to="/home/map" replace />} />
          <Route path="/home/map" element={<MapPage />} />
          <Route path="/home/activity" element={<ActivityPage />} />
          <Route path="/home/settings" element={<SettingsPage />} />
          <Route path="/home/account" element={<AccountPage />} />
          <Route path="/home/*" element={<Navigate to="/home/map" replace />} />
        </Route>
        <Route path="/timestamp-debug" element={<TimestampDebug />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <FontSizeProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
      </FontSizeProvider>
    </AuthProvider>
  )
}

export default App