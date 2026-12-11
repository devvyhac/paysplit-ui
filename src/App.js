import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { isCancel } from 'axios';
import { useState, useEffect } from 'react';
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
const AuthLoading = () => (_jsx("div", { className: "min-h-screen bg-[#FBFDFF] flex items-center justify-center", children: _jsx(Loader2, { className: "h-8 w-8 animate-spin text-[#24A0ED]" }) }));
const AppShell = () => {
    const { state, setAuth, clearAuth } = useAppState();
    const { key: viewKey } = useLocation();
    const accountView = JSON.stringify([state.user.id, viewKey]);
    const [openAccountView, setOpenAccountView] = useState(null);
    const openAccountDetails = () => setOpenAccountView(accountView);
    const [authChecked, setAuthChecked] = useState(false);
    // Check auth status on mount if we have tokens
    useEffect(() => {
        let mounted = true;
        // Safety timeout in case auth check hangs
        const timeoutId = setTimeout(() => {
            if (mounted)
                setAuthChecked(true);
        }, 5000);
        const checkAuth = async () => {
            try {
                if (apiClient.isAuthenticated()) {
                    try {
                        const user = await fetchUserProfile();
                        if (mounted)
                            setAuth(user);
                    }
                    catch (error) {
                        if (mounted && !isCancel(error)) {
                            apiClient.clearAuth();
                            clearAuth();
                        }
                    }
                }
                else if (mounted && state.isAuthenticated) {
                    clearAuth();
                }
            }
            finally {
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
        return _jsx(AuthLoading, {});
    }
    if (!state.isAuthenticated) {
        return (_jsxs(Routes, { children: [_jsx(Route, { path: "/auth", element: _jsx(AuthPage, {}) }), _jsx(Route, { path: "/verify-email", element: _jsx(AuthPage, {}) }), _jsx(Route, { path: "/reset-password", element: _jsx(AuthPage, {}) }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/auth", replace: true }) })] }));
    }
    const isAdmin = state.user.role === 'admin';
    return (_jsxs("div", { className: "min-h-screen bg-[#FBFDFF]", children: [_jsx(TopNavbar, { onOpenAccountDetails: openAccountDetails }), _jsxs(Routes, { children: [_jsx(Route, { path: "/auth", element: _jsx(Navigate, { to: "/dashboard", replace: true }) }), _jsx(Route, { path: "/verify-email", element: _jsx(AuthPage, {}) }), _jsx(Route, { path: "/reset-password", element: _jsx(AuthPage, {}) }), _jsx(Route, { path: "/dashboard", element: _jsx(DashboardPage, { onOpenAccountDetails: openAccountDetails }) }), _jsx(Route, { path: "/kyc", element: _jsx(KycOnboardingPage, {}) }), _jsxs(Route, { path: "/admin", element: isAdmin
                            ? _jsx(AdminLayout, {})
                            : _jsx("div", { className: "mx-auto max-w-3xl p-6", role: "alert", children: "Administrator privileges are required." }), children: [_jsx(Route, { index: true, element: _jsx(AdminOverviewPage, {}) }), _jsx(Route, { path: "users", element: _jsx(AdminUsersPage, {}) }), _jsx(Route, { path: "salary-payments", element: _jsx(AdminSalaryPaymentsPage, {}) }), _jsx(Route, { path: "audit-logs", element: _jsx(AdminAuditLogPage, {}) }), _jsx(Route, { path: "simulated-pay-ins", element: _jsx(AdminSimulatedPayInsPage, {}) }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/admin", replace: true }) })] }), _jsx(Route, { path: "/transactions", element: _jsx(TransactionsPage, {}) }), _jsx(Route, { path: "/destinations", element: _jsx(DestinationsPage, {}) }), _jsx(Route, { path: "/destinations/wallet/:id", element: _jsx(WalletDetailPage, {}) }), _jsx(Route, { path: "/destinations/beneficiary/:id", element: _jsx(BeneficiaryDetailPage, {}) }), _jsx(Route, { path: "/split-rules", element: _jsx(SplitRulesPage, {}) }), _jsx(Route, { path: "/analytics", element: _jsx(AnalyticsPage, {}) }), _jsx(Route, { path: "/profile", element: _jsx(ProfileSettingsPage, {}) }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/dashboard", replace: true }) })] }), openAccountView === accountView && (_jsx(AccountDetailsModal, { onClose: () => setOpenAccountView(null) }, accountView))] }));
};
export const App = () => {
    return (_jsx(AppStateProvider, { children: _jsx(BrowserRouter, { children: _jsx(AppShell, {}) }) }));
};
export default App;
