import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
import { Link } from 'react-router-dom';
export const PageHeader = ({ title, breadcrumbs, actions }) => {
    return (_jsxs("div", { className: "mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-semibold tracking-tight text-slate-900", children: title }), _jsx("nav", { className: "mt-1 flex items-center gap-1.5 text-xs", children: breadcrumbs.map((crumb, idx) => (_jsxs(React.Fragment, { children: [idx > 0 && _jsx("span", { className: "text-slate-400", children: "/" }), crumb.to ? (_jsx(Link, { to: crumb.to, className: "font-medium text-[#24A0ED] hover:underline", children: crumb.label })) : (_jsx("span", { className: "text-slate-500", children: crumb.label }))] }, crumb.label))) })] }), actions && _jsx("div", { className: "flex flex-wrap items-center gap-2.5", children: actions })] }));
};
