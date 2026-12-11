import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { adminSimulatedPayIns } from '../../api/adminSimulatedPayIns';

const SECTIONS = [
  { to: '/admin', label: 'Overview' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/salary-payments', label: 'Salary Payments' },
  { to: '/admin/audit-logs', label: 'Audit Log' },
];

/** Section tabs shared by the admin screens. Only the pay-ins tab depends on test pay-ins being available. */
export function AdminLayout() {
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
    ? [...SECTIONS, { to: '/admin/simulated-pay-ins', label: 'Test Pay-ins' }]
    : SECTIONS;

  return (
    <>
      <nav aria-label="Admin sections" className="mx-auto max-w-[1320px] px-4 pt-4 sm:px-6">
        <div className="flex gap-1 overflow-x-auto border-b border-[#E4E4E4]">
          {sections.map((section) => (
            <NavLink
              key={section.to}
              to={section.to}
              end
              className={({ isActive }) =>
                `whitespace-nowrap border-b-2 px-3 py-2 text-[13px] font-medium ${
                  isActive
                    ? 'border-[#24A0ED] font-semibold text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`
              }
            >
              {section.label}
            </NavLink>
          ))}
        </div>
      </nav>
      <Outlet />
    </>
  );
}
