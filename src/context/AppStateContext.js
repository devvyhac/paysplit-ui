import { jsx as _jsx } from "react/jsx-runtime";
// Every value here is a copy of an API response held in memory. Nothing is stored in the
// browser or worked out locally; each mutation calls the API and then reloads.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { isCancel } from 'axios';
import apiClient from '../api/client';
import { dashboardApi } from '../api/dashboard';
import { salaryAccountApi, salaryAccountError } from '../api/salaryAccount';
import { apiFailure, beneficiariesApi, BLOCKER_MESSAGES, rulesApi, splitsApi, transactionsApi, walletsApi, } from '../api/destinations';
const SALARY_BALANCE_POLL_MS = 15000;
const PENDING_PAYOUT_POLL_MS = 10000;
// Written by earlier versions, which kept their own copy of the data.
localStorage.removeItem('paysplit_app_state_v1');
localStorage.removeItem('paysplit_wallet_colors');
const SIGNED_OUT = {
    isAuthenticated: false,
    user: {
        id: '',
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        memberSince: '',
        kycStatus: 'UNVERIFIED',
        kycTier: '',
        expectedPaydayDay: null,
        nextSalaryDate: null,
    },
    wallets: [],
    beneficiaries: [],
    rules: [],
    transactions: [],
    salaryBalanceKobo: 0,
    lastSplit: null,
    dashboard: null,
};
const AppStateContext = createContext(undefined);
const fail = (error, fallback) => {
    const f = apiFailure(error, fallback);
    return { ok: false, error: f.message, code: f.code };
};
export const AppStateProvider = ({ children }) => {
    const [state, setState] = useState(SIGNED_OUT);
    const [salaryBalanceStatus, setSalaryBalanceStatus] = useState('loading');
    const [liveDataStatus, setLiveDataStatus] = useState('idle');
    const [balanceTick, setBalanceTick] = useState(0);
    const seenBalance = useRef(null);
    const { isAuthenticated } = state;
    const userId = state.user.id;
    const [dashboardError, setDashboardError] = useState(null);
    const dashboardRequest = useRef(0);
    const reloadDashboard = useCallback(async () => {
        if (!isAuthenticated)
            return;
        // Only the newest request may write, so a slow older answer cannot undo it.
        const request = ++dashboardRequest.current;
        try {
            const dashboard = await dashboardApi.get();
            if (request !== dashboardRequest.current)
                return;
            setState((prev) => (prev.user.id === userId ? { ...prev, dashboard } : prev));
            setDashboardError(null);
        }
        catch (error) {
            if (request !== dashboardRequest.current || isCancel(error))
                return;
            setDashboardError(apiFailure(error, '').code === 'EMAIL_NOT_VERIFIED'
                ? 'Verify your email address to see your dashboard figures.'
                : 'Could not load your dashboard figures.');
        }
    }, [isAuthenticated, userId]);
    const refreshLive = useCallback(async () => {
        if (!isAuthenticated)
            return;
        const dashboardLoaded = reloadDashboard();
        const [wallets, beneficiaries, rules, transactions, lastSplit] = await Promise.allSettled([
            walletsApi.list(),
            beneficiariesApi.list(),
            rulesApi.list(),
            transactionsApi.list(),
            splitsApi.latestRun(),
        ]);
        setState((prev) => {
            // A late response must not land in another account's session.
            if (prev.user.id !== userId)
                return prev;
            return {
                ...prev,
                wallets: wallets.status === 'fulfilled' ? wallets.value : prev.wallets,
                beneficiaries: beneficiaries.status === 'fulfilled' ? beneficiaries.value : prev.beneficiaries,
                rules: rules.status === 'fulfilled' ? rules.value : prev.rules,
                transactions: transactions.status === 'fulfilled' ? transactions.value : prev.transactions,
                lastSplit: lastSplit.status === 'fulfilled' ? lastSplit.value : prev.lastSplit,
            };
        });
        setLiveDataStatus([wallets, beneficiaries, rules, transactions, lastSplit].every((r) => r.status === 'fulfilled')
            ? 'ready'
            : 'error');
        setBalanceTick((n) => n + 1);
        await dashboardLoaded;
    }, [isAuthenticated, userId, reloadDashboard]);
    useEffect(() => {
        seenBalance.current = null;
        setDashboardError(null);
        if (!isAuthenticated) {
            setLiveDataStatus('idle');
            return;
        }
        setLiveDataStatus('loading');
        void refreshLive();
        const onFocus = () => void refreshLive();
        window.addEventListener('focus', onFocus);
        return () => window.removeEventListener('focus', onFocus);
    }, [isAuthenticated, userId, refreshLive]);
    // The ledger is the source of truth for the salary balance. A change means the backend
    // did something on its own (salary arrived, a split or payout ran), so reload the rest.
    useEffect(() => {
        if (!isAuthenticated)
            return;
        let controller = null;
        let active = true;
        const load = async () => {
            controller?.abort();
            controller = new AbortController();
            try {
                const data = await salaryAccountApi.balance(controller.signal);
                if (!active || !Number.isSafeInteger(data.balance_kobo)) {
                    if (active)
                        setSalaryBalanceStatus('unavailable');
                    return;
                }
                setState((prev) => prev.salaryBalanceKobo === data.balance_kobo ? prev : { ...prev, salaryBalanceKobo: data.balance_kobo });
                setSalaryBalanceStatus('live');
                const changed = seenBalance.current !== null && seenBalance.current !== data.balance_kobo;
                seenBalance.current = data.balance_kobo;
                if (changed)
                    void refreshLive();
            }
            catch (error) {
                if (!active || controller?.signal.aborted)
                    return;
                if (salaryAccountError(error).code === 'COLLECTION_ACCOUNT_NOT_FOUND') {
                    setState((prev) => (prev.salaryBalanceKobo === 0 ? prev : { ...prev, salaryBalanceKobo: 0 }));
                    setSalaryBalanceStatus('none');
                }
                else {
                    setSalaryBalanceStatus('unavailable');
                }
            }
        };
        setSalaryBalanceStatus('loading');
        void load();
        const timer = window.setInterval(() => void load(), SALARY_BALANCE_POLL_MS);
        return () => {
            active = false;
            controller?.abort();
            window.clearInterval(timer);
        };
    }, [isAuthenticated, userId, balanceTick, refreshLive]);
    // A payout that succeeds leaves the salary balance unchanged, so watch pending ones directly.
    const hasPendingPayouts = (state.dashboard?.pending_payouts_kobo ?? 0) > 0;
    useEffect(() => {
        if (!hasPendingPayouts)
            return;
        const timer = window.setInterval(() => void reloadDashboard(), PENDING_PAYOUT_POLL_MS);
        return () => window.clearInterval(timer);
    }, [hasPendingPayouts, reloadDashboard]);
    const setAuth = useCallback((user) => {
        setState((prev) => ({ ...(prev.user.id === user.id ? prev : SIGNED_OUT), isAuthenticated: true, user }));
    }, []);
    const clearAuth = useCallback(() => setState(SIGNED_OUT), []);
    const logout = useCallback(async () => {
        const request = apiClient.logout();
        setState(SIGNED_OUT);
        await request;
    }, []);
    const updateProfile = useCallback((patch) => {
        setState((prev) => ({ ...prev, user: { ...prev.user, ...patch } }));
    }, []);
    /** Call the API, then reload so the screen shows what the backend now holds. */
    const mutate = async (action, fallback) => {
        try {
            const data = await action();
            await refreshLive();
            return { ok: true, data };
        }
        catch (error) {
            return fail(error, fallback);
        }
    };
    const ok = (result) => ({
        ok: result.ok,
        error: result.error,
        code: result.code,
    });
    const createWallet = (input) => mutate(() => walletsApi.create(input), 'Could not create the wallet.');
    const updateWallet = async (walletId, patch) => ok(await mutate(() => walletsApi.update(walletId, patch), 'Could not update the wallet.'));
    const archiveWallet = async (walletId) => {
        const result = ok(await mutate(() => walletsApi.archive(walletId), 'Could not remove the wallet.'));
        if (result.code === 'WALLET_HAS_FUNDS') {
            return { ...result, error: 'Move this wallet’s funds back to your salary account before removing it.' };
        }
        if (result.code === 'WALLET_HAS_PENDING_ACTIVITY') {
            return { ...result, error: 'This wallet has pending activity. Try again once it settles.' };
        }
        return result;
    };
    const moveWalletToSalary = async (walletId, amountKobo) => ok(await mutate(() => walletsApi.moveToSalary(walletId, amountKobo, crypto.randomUUID()), 'Could not move funds.'));
    const createBeneficiary = async (input) => {
        const { bankCode } = input;
        if (!bankCode)
            return { ok: false, error: 'Choose a bank first.' };
        return mutate(() => beneficiariesApi.create({ ...input, bankCode }), 'Could not save the beneficiary.');
    };
    const updateBeneficiary = async (id, patch) => ok(await mutate(() => beneficiariesApi.update(id, patch), 'Could not update the beneficiary.'));
    const deleteBeneficiary = async (id) => ok(await mutate(() => beneficiariesApi.remove(id), 'Could not remove the beneficiary.'));
    const saveRule = async (input) => {
        const { id } = input;
        if (id)
            return mutate(() => rulesApi.update(id, input), 'Could not save the rule.');
        try {
            const draft = await rulesApi.create(input);
            try {
                const active = await rulesApi.transition(draft.id, 'activate');
                await refreshLive();
                return { ok: true, data: active };
            }
            catch (error) {
                await refreshLive();
                return {
                    ok: true,
                    data: draft,
                    warning: `Rule saved as a draft and not yet active: ${apiFailure(error, 'activation failed').message}`,
                };
            }
        }
        catch (error) {
            return fail(error, 'Could not save the rule.');
        }
    };
    const toggleRuleStatus = async (ruleId, status) => {
        const rule = state.rules.find((r) => r.id === ruleId);
        if (!rule)
            return { ok: false, error: 'Rule not found' };
        const wantActive = (status ?? (rule.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE')) === 'ACTIVE';
        const action = !wantActive ? 'pause' : rule.backendStatus === 'draft' ? 'activate' : 'resume';
        return ok(await mutate(() => rulesApi.transition(ruleId, action), 'Could not change the rule status.'));
    };
    const deleteRule = async (ruleId) => ok(await mutate(() => rulesApi.remove(ruleId), 'Could not delete the rule.'));
    const previewLiveSplit = async () => {
        try {
            const plan = await splitsApi.preview();
            const blockers = (plan.blockers ?? []).map((code) => {
                if (code === 'NO_ALLOCATIONS' && plan.source === 'balance')
                    return 'No active split rule can allocate funds from this balance.';
                return BLOCKER_MESSAGES[code] ?? code;
            });
            return { ok: true, data: { plan, blockers } };
        }
        catch (error) {
            return fail(error, 'Could not preview the split.');
        }
    };
    const runLiveSplit = (plan, idempotencyKey) => mutate(() => splitsApi.runNow(plan, idempotencyKey), 'The split could not be run.');
    const value = {
        state,
        salaryBalanceStatus,
        liveDataStatus,
        refreshLive,
        dashboardError,
        reloadDashboard,
        setAuth,
        clearAuth,
        logout,
        updateProfile,
        createWallet,
        updateWallet,
        archiveWallet,
        moveWalletToSalary,
        createBeneficiary,
        updateBeneficiary,
        deleteBeneficiary,
        saveRule,
        toggleRuleStatus,
        deleteRule,
        previewLiveSplit,
        runLiveSplit,
    };
    return _jsx(AppStateContext.Provider, { value: value, children: children });
};
export function useAppState() {
    const ctx = useContext(AppStateContext);
    if (!ctx)
        throw new Error('useAppState must be used inside AppStateProvider');
    return ctx;
}
