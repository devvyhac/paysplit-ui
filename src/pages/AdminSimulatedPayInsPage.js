import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { adminSimulatedPayIns } from '../api/adminSimulatedPayIns';
import { customerError } from '../api/customer';
import { useAppState } from '../context/AppStateContext';
const field = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';
const button = 'rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50';
const card = 'space-y-4 rounded-xl border border-slate-200 bg-white p-5';
export function AdminSimulatedPayInsPage() {
    const { state } = useAppState();
    const [customers, setCustomers] = useState(null);
    const [customerId, setCustomerId] = useState('');
    const [details, setDetails] = useState(null);
    const [amount, setAmount] = useState('');
    const [delay, setDelay] = useState('0');
    const [reference, setReference] = useState('');
    const [result, setResult] = useState(null);
    const [pageError, setPageError] = useState(null);
    const [detailsError, setDetailsError] = useState(null);
    const [operationError, setOperationError] = useState(null);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        const request = new AbortController();
        void adminSimulatedPayIns.customers(request.signal).then(setCustomers).catch((error) => {
            if (!request.signal.aborted)
                setPageError(customerError(error, 'Could not load eligible customers.'));
        });
        return () => request.abort();
    }, []);
    useEffect(() => {
        if (!customerId)
            return;
        const request = new AbortController();
        void adminSimulatedPayIns.customer(customerId, request.signal).then(setDetails).catch((error) => {
            if (!request.signal.aborted)
                setDetailsError(customerError(error, 'Could not load the selected customer.'));
        });
        return () => request.abort();
    }, [customerId]);
    async function run(action) {
        setBusy(true);
        setOperationError(null);
        try {
            const response = await action();
            setResult(response);
            setReference(response.reference);
        }
        catch (error) {
            setOperationError(customerError(error, 'Could not complete the test pay-in request.'));
        }
        finally {
            setBusy(false);
        }
    }
    function submit(event) {
        event.preventDefault();
        const input = { customer_id: customerId, amount_kobo: Number(amount), delay_seconds: Number(delay) };
        if (!Number.isSafeInteger(input.amount_kobo) || input.amount_kobo < 1
            || !Number.isInteger(input.delay_seconds) || input.delay_seconds < 0 || input.delay_seconds > 3600) {
            setOperationError('Enter a positive whole number of kobo and a delay from 0 to 3600 seconds.');
            return;
        }
        const storageKey = 'paysplit:simulated-pay-in:' + JSON.stringify([state.user.id, input]);
        void run(async () => {
            const key = sessionStorage.getItem(storageKey) ?? crypto.randomUUID();
            sessionStorage.setItem(storageKey, key);
            const response = await adminSimulatedPayIns.submit(input, key);
            if (sessionStorage.getItem(storageKey) === key)
                sessionStorage.removeItem(storageKey);
            return response;
        });
    }
    function checkStatus(event) {
        event.preventDefault();
        if (reference.trim())
            void run(() => adminSimulatedPayIns.status(reference.trim()));
    }
    return (_jsxs("main", { className: "mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6", children: [_jsxs("header", { children: [_jsx("h1", { className: "text-2xl font-semibold text-slate-950", children: "Test salary pay-ins" }), _jsx("p", { className: "mt-1 text-sm text-slate-600", children: "Send a test credit to a customer\u2019s salary account. No real money is received." })] }), pageError ? _jsx("p", { role: "alert", children: pageError }) : (_jsxs("div", { className: "grid items-start gap-5 md:grid-cols-2", children: [_jsxs("form", { onSubmit: submit, className: card, children: [_jsx("h2", { className: "font-semibold", children: "Submit a test credit" }), _jsxs("label", { className: "block text-sm font-medium", children: ["Customer", _jsxs("select", { className: field, value: customerId, disabled: busy || !customers?.length, onChange: (event) => {
                                            setDetails(null);
                                            setDetailsError(null);
                                            setCustomerId(event.target.value);
                                        }, required: true, children: [_jsx("option", { value: "", children: customers ? 'Select a customer' : 'Loading customers…' }), customers?.map((customer) => (_jsxs("option", { value: customer.id, children: [customer.first_name, " ", customer.last_name, " \u00B7 ", customer.email_masked, " \u00B7 ", customer.account_number_masked.slice(-4), " \u00B7 ID ", customer.id.slice(0, 8)] }, customer.id)))] })] }), customers?.length === 0 && _jsx("p", { className: "text-sm", children: "No eligible test accounts." }), detailsError && _jsx("p", { role: "alert", className: "text-sm text-red-700", children: detailsError }), details && (_jsxs("div", { className: "space-y-2 rounded-lg bg-slate-50 p-3 text-sm", children: [_jsx("p", { className: "font-semibold", children: "Test account" }), _jsxs("p", { children: [details.bank_name, " \u00B7 ", details.account_number_masked] }), _jsxs("p", { className: "break-all", children: ["Customer ID ", details.id] }), _jsx("p", { children: details.account_name }), _jsx("p", { className: "font-semibold", children: "Active split rules" }), details.rules.length ? (_jsx("ul", { className: "space-y-1", children: details.rules.map((rule) => (_jsxs("li", { children: ["Priority ", rule.priority, " \u00B7 ", rule.name, " \u00B7 ", rule.destination_name, " (", rule.destination_type, ") \u00B7 ", ' ', rule.method === 'fixed' ? `${BigInt(rule.value).toLocaleString()} kobo` : `${Number(rule.value) / 100}%`] }, rule.id))) })) : _jsx("p", { children: "No active split rules." })] })), _jsxs("label", { className: "block text-sm font-medium", children: ["Amount (NGN kobo)", _jsx("input", { className: field, type: "number", min: "1", step: "1", value: amount, required: true, disabled: busy, onChange: (event) => setAmount(event.target.value) })] }), _jsxs("label", { className: "block text-sm font-medium", children: ["Delay (seconds)", _jsx("input", { className: field, type: "number", min: "0", max: "3600", step: "1", value: delay, required: true, disabled: busy, onChange: (event) => setDelay(event.target.value) })] }), _jsx("button", { type: "submit", className: button, disabled: busy || details?.id !== customerId, children: "Submit test pay-in" })] }), _jsxs("section", { className: card, children: [_jsx("h2", { className: "font-semibold", children: "Pay-in status" }), _jsxs("form", { className: "space-y-3", onSubmit: checkStatus, children: [_jsxs("label", { className: "block text-sm font-medium", children: ["Reference", _jsx("input", { className: field, value: reference, disabled: busy, required: true, onChange: (event) => setReference(event.target.value) })] }), _jsx("button", { type: "submit", className: button, disabled: busy || !reference.trim(), children: "Check status" })] }), result && (_jsxs("div", { className: "space-y-2 rounded-lg bg-slate-50 p-3 text-sm", children: [_jsxs("div", { role: "status", children: [_jsx("p", { className: "font-semibold", children: result.status === 'credited' ? 'Test credit posted' : result.status === 'scheduled'
                                                    ? 'Test credit scheduled' : 'Test credit failed' }), _jsx("p", { className: "break-all", children: result.reference }), _jsxs("p", { children: [result.amount_kobo.toLocaleString(), " kobo \u00B7 Account ", result.account_number_masked] }), _jsxs("p", { children: [result.credited_at ? 'Credited' : 'Scheduled', " ", new Date(result.credited_at ?? result.scheduled_at).toLocaleString()] }), result.split_status === 'queued' && _jsx("p", { children: "Split job queued." }), (result.split_status === 'processing' || result.split_status === 'pending') && _jsx("p", { children: "Split processing is underway." }), result.split_status === 'successful' && _jsx("p", { children: "Split completed successfully." }), result.split_status === 'partially_completed' && _jsx("p", { children: "Split partially completed." }), result.split_status === 'failed' && _jsx("p", { children: "Split execution failed." }), result.split_status === 'not_executed' && _jsx("p", { children: "No split execution was committed; check eligibility and active rules." }), result.duplicate && _jsx("p", { children: "Duplicate acknowledged." }), result.failure_code && _jsx("p", { children: result.failure_code === 'SIMULATOR_CUSTOMER_INELIGIBLE'
                                                    ? 'The customer is no longer eligible.' : 'Delivery failed after retrying.' })] }), result.status === 'credited' && (_jsx("button", { type: "button", className: button, disabled: busy, onClick: () => void run(() => adminSimulatedPayIns.replay(result.reference)), children: "Replay event" }))] }))] }), operationError && _jsx("p", { role: "alert", className: "text-sm text-red-700 md:col-span-2", children: operationError })] }))] }));
}
