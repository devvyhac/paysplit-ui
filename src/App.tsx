import { MotionConfig } from 'framer-motion';
import { isCancel } from 'axios';
import React, { useState, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AdminLayout } from './components/layout/AdminLayout';
import { TopNavbar } from './components/layout/TopNavbar';
import { AccountDetailsModal } from './components/modals/AccountDetailsModal';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { AdminAuditLogPage } from './pages/AdminAuditLogPage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
import { AdminSalaryPaymentsPage } from './pages/AdminSalaryPaymentsPage';
import { AdminSimulatedPayInsPage } from './pages/AdminSimulatedPayInsPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuthPage } from './pages/AuthPage';
import { BeneficiaryDetailPage } from './pages/BeneficiaryDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { DestinationsPage } from './pages/DestinationsPage';
import { KycOnboardingPage } from './pages/KycOnboardingPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { SplitRulesPage } from './pages/SplitRulesPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { WalletDetailPage } from './pages/WalletDetailPage';
import apiClient from './api/client';
import { fetchUserProfile } from './api/customer';

const AuthLoading: React.FC = () => (
  <div className="min-h-screen bg-[#FBFDFF] flex items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin text-[#24A0ED]" />
  </div>
);

const AppShell: React.FC = () => {
  const { state, setAuth, clearAuth } = useAppState();
  const { key: viewKey } = useLocation();
  const accountView = JSON.stringify([state.user.id, viewKey]);
  const [openAccountView, setOpenAccountView] = useState<string | null>(null);
  const openAccountDetails = () => setOpenAccountView(accountView);
  const [authChecked, setAuthChecked] = useState(false);

  // Check auth status on mount if we have tokens
  useEffect(() => {
    let mounted = true;
    // Safety timeout in case auth check hangs
    const timeoutId = setTimeout(() => {
      if (mounted) setAuthChecked(true);
    }, 5000);

    const checkAuth = async () => {
      try {
        if (apiClient.isAuthenticated()) {
          try {
            const user = await fetchUserProfile();
            if (mounted) setAuth(user);
          } catch (error) {
            if (mounted && !isCancel(error)) {
              apiClient.clearAuth();
              clearAuth();
            }
          }
        } else if (mounted && state.isAuthenticated) {
          clearAuth();
        }
      } finally {
        if (mounted) {
          clearTimeout(timeoutId);
          setAuthChecked(true);
        }
      }
    };
    checkAuth();
    return () => { mounted = false; clearTimeout(timeoutId); };
  }, [setAuth, clearAuth, state.isAuthenticated]);

  useEffect(() => {
    setOpenAccountView(null);
  }, [accountView, state.isAuthenticated]);

  if (!authChecked) {
    return <AuthLoading />;
  }

  if (!state.isAuthenticated) {
    return (
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/verify-email" element={<AuthPage />} />
        <Route path="/reset-password" element={<AuthPage />} />
        <Route path="*" element={<Navigate to="/auth" replace />} />
      </Routes>
    );
  }

  const isAdmin = state.user.role === 'admin';

  return (
    <div className="min-h-screen bg-[#FBFDFF] pb-20 sm:pb-0">
      <TopNavbar onOpenAccountDetails={openAccountDetails} />
      <Routes>
        <Route path="/auth" element={<Navigate to="/dashboard" replace />} />
        <Route path="/verify-email" element={<AuthPage />} />
        <Route path="/reset-password" element={<AuthPage />} />
        <Route
          path="/dashboard"
          element={<DashboardPage onOpenAccountDetails={openAccountDetails} />}
        />
        <Route path="/kyc" element={<KycOnboardingPage />} />
        <Route path="/admin" element={isAdmin
          ? <AdminLayout />
          : <div className="mx-auto max-w-3xl p-6" role="alert">Administrator privileges are required.</div>}
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="salary-payments" element={<AdminSalaryPaymentsPage />} />
          <Route path="audit-logs" element={<AdminAuditLogPage />} />
          <Route path="simulated-pay-ins" element={<AdminSimulatedPayInsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/destinations" element={<DestinationsPage />} />
        <Route path="/destinations/wallet/:id" element={<WalletDetailPage />} />
        <Route path="/destinations/beneficiary/:id" element={<BeneficiaryDetailPage />} />
        <Route
          path="/split-rules"
          element={<SplitRulesPage />}
        />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route
          path="/profile"
          element={<ProfileSettingsPage />}
        />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>

      <AccountDetailsModal
        open={openAccountView === accountView}
        accountKey={accountView}
        onClose={() => setOpenAccountView(null)}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <AppStateProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AppStateProvider>
    </MotionConfig>
  );
};

export default App;