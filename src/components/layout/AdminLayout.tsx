import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Banknote,
  FlaskConical,
  LayoutDashboard,
  ScrollText,
  Users,
} from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { adminSimulatedPayIns } from '../../api/adminSimulatedPayIns';

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

const SECTIONS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/salary-payments', label: 'Salary Payments', icon: Banknote },
  { to: '/admin/audit-logs', label: 'Audit Log', icon: ScrollText },
];

/** Section tabs shared by the admin screens. Only the pay-ins tab depends on test pay-ins being available. */
export function AdminLayout() {
  const { pathname } = useLocation();
  const [simulator, setSimulator] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    adminSimulatedPayIns.customers(controller.signal).then(
      () => !controller.signal.aborted && setSimulator(true),
      () => undefined // Hidden where the API does not offer simulated pay-ins.
    );
    return () => controller.abort();
  }, []);

  const sections = simulator
    ? [...SECTIONS, { to: '/admin/simulated-pay-ins', label: 'Test Pay-ins', icon: FlaskConical }]
    : SECTIONS;

  return (
    <>
      <nav
        aria-label="Admin sections"
        className="sticky top-14 z-20 border-b border-[#E4E4E4] bg-white/95 backdrop-blur-md sm:static sm:z-auto sm:mx-auto sm:max-w-[1320px] sm:border-b-0 sm:bg-transparent sm:px-6 sm:pt-4 sm:backdrop-blur-none"
      >
        <div className="relative px-3.5 py-2 sm:rounded-xl sm:border sm:border-[#E4E4E4] sm:bg-white sm:p-1 sm:shadow-card lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:border-b lg:border-[#E4E4E4]">
            <AnimatePresence initial={false}>
              {sections.map((section) => {
                const Icon = section.icon;
                return (
                  <motion.div
                    key={section.to}
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: 0.22, ease: IOS_EASE }}
                    className="shrink-0"
                  >
                    <NavLink
                      to={section.to}
                      end
                      className={({ isActive }) =>
                        `relative inline-flex items-center whitespace-nowrap rounded-lg px-3 py-2 text-xs transition-colors lg:rounded-none lg:text-[13px] ${
                          isActive
                            ? 'font-semibold text-[#24A0ED] lg:text-slate-900'
                            : 'font-medium text-slate-600 hover:text-slate-900 lg:text-slate-500'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId="admin-pill-indicator"
                              transition={IOS_SPRING}
                              className="absolute inset-0 rounded-lg border border-[#24A0ED]/25 bg-[#F4F9FF] lg:hidden"
                            />
                          )}
                          {isActive && (
                            <motion.span
                              layoutId="admin-desktop-underline"
                              transition={IOS_SPRING}
                              className="hidden lg:block absolute inset-x-0 bottom-0 h-[2px] bg-[#24A0ED]"
                            />
                          )}
                          <motion.span
                            whileTap={{ scale: 0.97, opacity: 0.76 }}
                            transition={IOS_TAP_TRANSITION}
                            style={{ willChange: 'transform, opacity' }}
                            className="relative z-10 inline-flex items-center gap-1.5"
                          >
                            <Icon className="h-3.5 w-3.5 shrink-0 lg:hidden" />
                            <span>{section.label}</span>
                          </motion.span>
                        </>
                      )}
                    </NavLink>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-white via-white/80 to-transparent sm:hidden"
          />
        </div>
      </nav>

      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: IOS_EASE }}
        style={{ willChange: 'transform, opacity' }}
      >
        <Outlet />
      </motion.div>
    </>
  );
}
