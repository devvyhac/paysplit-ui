import React, { useState } from 'react';
import { LogOut, Search, Settings, ShieldCheck, WalletCards, X } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { NotificationsMenu } from './NotificationsMenu';

interface TopNavbarProps {
  onOpenAccountDetails: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({ onOpenAccountDetails }) => {
  const { state, logout } = useAppState();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const navItems = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/transactions', label: 'Transactions' },
    { to: '/destinations', label: 'Destinations' },
    { to: '/split-rules', label: 'Split Rules' },
    { to: '/analytics', label: 'Analytics' },
    ...(state.user.role === 'admin' ? [{ to: '/admin', label: 'Admin' }] : []),
  ];

  const initials = `${state.user.firstName?.[0] ?? 'P'}${state.user.lastName?.[0] ?? 'C'}`.toUpperCase();

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(`/transactions?q=${encodeURIComponent(searchTerm.trim())}`);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E4E4E4] bg-white">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <NavLink to="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#24A0ED] text-white shadow-sm">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2.2" />
              <path d="M7 17L17 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
          <span className="text-[17px] font-semibold tracking-tight text-slate-900">Paysplit</span>
        </NavLink>

        {/* Center Tabs */}
        <nav className="hidden items-center md:flex">
          <div className="flex items-center rounded-lg border border-[#E4E4E4] bg-white overflow-hidden">
            {navItems.map((item, idx) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative px-4 py-2 text-[13px] font-medium transition-colors ${
                    idx > 0 ? 'border-l border-[#E4E4E4]' : ''
                  } ${
                    isActive
                      ? 'bg-[#F8FBFF] text-slate-900 font-semibold'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#24A0ED]" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search transactions"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E4] bg-white text-slate-600 hover:bg-slate-50"
          >
            <Search className="h-4 w-4" />
          </button>

          <NotificationsMenu key={state.user.id} onOpen={() => setMenuOpen(false)} />

          {/* User Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setMenuOpen((v) => !v);
              }}
              className="flex items-center gap-2 rounded-lg border border-[#E4E4E4] bg-white px-2.5 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[11px] font-semibold text-white">
                {initials}
              </span>
              <span className="hidden sm:inline">{state.user.firstName}</span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#E4E4E4] bg-white p-2 shadow-modal z-40">
                <div className="border-b border-slate-100 px-3 py-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {state.user.firstName} {state.user.lastName}
                  </p>
                  <p className="text-xs text-slate-500">{state.user.email}</p>
                  <span
                    className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      state.user.kycStatus === 'VERIFIED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {state.user.kycStatus === 'VERIFIED' ? 'KYC Verified' : 'KYC Unverified'}
                  </span>
                </div>

                <div className="mt-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAccountDetails();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#24A0ED] hover:bg-[#F4F9FF]"
                  >
                    <WalletCards className="h-4 w-4" />
                    Salary Account Setup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/profile');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Settings className="h-4 w-4 text-slate-500" />
                    Profile & Settings
                  </button>
                  {state.user.kycStatus !== 'VERIFIED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate('/kyc');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <ShieldCheck className="h-4 w-4 text-slate-500" />
                      Complete KYC Onboarding
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                      navigate('/auth');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="flex overflow-x-auto border-t border-[#E4E4E4] px-3 py-1.5 md:hidden gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium ${
                isActive ? 'bg-[#F4F9FF] text-[#24A0ED] font-semibold' : 'text-slate-600'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </div>

      {/* Inline Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#E4E4E4] bg-[#F8FBFF] px-4 py-2.5">
          <form onSubmit={handleQuickSearch} className="mx-auto flex max-w-[1320px] items-center gap-2">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search ledger references, wallets, or beneficiaries..."
              autoFocus
              className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#24A0ED] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1B8CD4]"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </header>
  );
};
