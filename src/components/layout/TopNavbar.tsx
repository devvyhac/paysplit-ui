import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  GitFork,
  Home,
  ListOrdered,
  LogOut,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Wallet,
  WalletCards,
  X,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { NotificationsMenu } from './NotificationsMenu';

interface TopNavbarProps {
  onOpenAccountDetails: () => void;
}

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

export const TopNavbar: React.FC<TopNavbarProps> = ({ onOpenAccountDetails }) => {
  const { state, logout } = useAppState();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: Home },
    { to: '/transactions', label: 'Transactions', mobileLabel: 'Activity', icon: ListOrdered },
    { to: '/destinations', label: 'Destinations', mobileLabel: 'Wallets', icon: Wallet },
    { to: '/split-rules', label: 'Split Rules', mobileLabel: 'Rules', icon: GitFork },
    { to: '/analytics', label: 'Analytics', mobileLabel: 'Stats', icon: BarChart3 },
    ...(state.user.role === 'admin'
      ? [{ to: '/admin', label: 'Admin', mobileLabel: 'Admin', icon: Shield }]
      : []),
  ];

  const initials = `${state.user.firstName?.[0] ?? 'P'}${state.user.lastName?.[0] ?? 'C'}`.toUpperCase();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [menuOpen]);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(`/transactions?q=${encodeURIComponent(searchTerm.trim())}`);
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E4E4E4] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 sm:h-16 max-w-[1320px] items-center justify-between px-3.5 sm:px-6">
          {/* Brand */}
          <NavLink to="/dashboard" className="flex items-center gap-2 sm:gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#24A0ED] text-white shadow-sm">
              <img src="/logo.png" alt="" aria-hidden="true" className="h-5 w-5 object-contain" />
            </div>
            <span className="text-[16px] sm:text-[17px] font-semibold tracking-tight text-slate-900">
              Paysplit
            </span>
          </NavLink>

          {/* Desktop Center Tabs (1024px+) */}
          <nav className="hidden items-center lg:flex" aria-label="Primary navigation">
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
                        <motion.span
                          layoutId="desktop-nav-underline"
                          transition={IOS_SPRING}
                          className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#24A0ED]"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.72 }}
              transition={IOS_TAP_TRANSITION}
              onClick={() => {
                setSearchOpen((v) => !v);
                setMenuOpen(false);
              }}
              aria-label="Search transactions"
              style={{ willChange: 'transform, opacity' }}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E4] bg-white text-slate-600 hover:bg-slate-50"
            >
              <Search className="h-4 w-4" />
            </motion.button>

            <NotificationsMenu key={state.user.id} onOpen={() => setMenuOpen(false)} />

            {/* User Dropdown */}
            <div ref={menuContainerRef} className="relative">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97, opacity: 0.78 }}
                transition={IOS_TAP_TRANSITION}
                onClick={() => {
                  setMenuOpen((v) => !v);
                  setSearchOpen(false);
                }}
                style={{ willChange: 'transform, opacity' }}
                className="flex items-center gap-2 rounded-lg border border-[#E4E4E4] bg-white px-2 sm:px-2.5 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[11px] font-semibold text-white">
                  {initials}
                </span>
                <span className="hidden sm:inline">{state.user.firstName}</span>
              </motion.button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.96 }}
                    transition={{ duration: 0.2, ease: IOS_EASE }}
                    style={{ transformOrigin: 'top right', willChange: 'transform, opacity' }}
                    className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#E4E4E4] bg-white p-2 shadow-modal z-40"
                  >
                    <div className="border-b border-slate-100 px-3 py-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {state.user.firstName} {state.user.lastName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{state.user.email}</p>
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
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98, opacity: 0.78 }}
                        transition={IOS_TAP_TRANSITION}
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenAccountDetails();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#24A0ED] hover:bg-[#F4F9FF]"
                      >
                        <WalletCards className="h-4 w-4" />
                        Salary Account Setup
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98, opacity: 0.78 }}
                        transition={IOS_TAP_TRANSITION}
                        onClick={() => {
                          setMenuOpen(false);
                          navigate('/profile');
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Settings className="h-4 w-4 text-slate-500" />
                        Profile & Settings
                      </motion.button>
                      {state.user.kycStatus !== 'VERIFIED' && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.98, opacity: 0.78 }}
                          transition={IOS_TAP_TRANSITION}
                          onClick={() => {
                            setMenuOpen(false);
                            navigate('/kyc');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <ShieldCheck className="h-4 w-4 text-slate-500" />
                          Complete KYC Onboarding
                        </motion.button>
                      )}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98, opacity: 0.78 }}
                        transition={IOS_TAP_TRANSITION}
                        onClick={() => {
                          setMenuOpen(false);
                          logout();
                          navigate('/auth');
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Tablet Sub-Nav (640px - 1023px) */}
        <nav
          aria-label="Tablet navigation"
          className="hidden sm:flex lg:hidden items-center justify-center gap-1 overflow-x-auto border-t border-[#E4E4E4] bg-white px-4 py-1.5"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive ? 'text-[#24A0ED] font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="tablet-nav-pill"
                      transition={IOS_SPRING}
                      className="absolute inset-0 rounded-lg bg-[#F4F9FF]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Inline Search Bar */}
        <AnimatePresence initial={false}>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: IOS_EASE }}
              className="overflow-hidden border-t border-[#E4E4E4] bg-[#F8FBFF]"
            >
              <form
                onSubmit={handleQuickSearch}
                className="mx-auto flex max-w-[1320px] items-center gap-2 px-3.5 sm:px-6 py-2.5 min-w-0"
              >
                <Search className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search references, wallets, or beneficiaries..."
                  autoFocus
                  className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97, opacity: 0.85 }}
                  transition={IOS_TAP_TRANSITION}
                  className="shrink-0 rounded-lg bg-[#24A0ED] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1B8CD4]"
                >
                  Search
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97, opacity: 0.72 }}
                  transition={IOS_TAP_TRANSITION}
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </motion.button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Bottom Tab Bar (< 640px) */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E4E4E4] bg-white/95 backdrop-blur-md px-1.5 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-center justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors ${
                    isActive ? 'text-[#24A0ED]' : 'text-slate-500 hover:text-slate-800'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="mobile-nav-pill"
                        transition={IOS_SPRING}
                        className="absolute inset-0 rounded-xl bg-[#F4F9FF]"
                      />
                    )}
                    <motion.span
                      whileTap={{ scale: 0.95, opacity: 0.75 }}
                      transition={IOS_TAP_TRANSITION}
                      className="relative z-10 flex flex-col items-center justify-center gap-0.5 min-w-0 w-full"
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.8]'}`} />
                      <span
                        className={`text-[10px] leading-tight truncate max-w-full ${
                          isActive ? 'font-semibold' : 'font-medium'
                        }`}
                      >
                        {item.mobileLabel}
                      </span>
                    </motion.span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </>
  );
};
