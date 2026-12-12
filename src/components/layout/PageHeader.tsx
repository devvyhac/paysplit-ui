import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface PageHeaderProps {
  title: string;
  breadcrumbs: BreadcrumbItem[];
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, breadcrumbs, actions }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: IOS_EASE }}
      className="mb-4 flex items-center justify-between gap-3 sm:mb-6 sm:gap-4"
    >
      <div className="min-w-0 flex-1">
        <h1 className="text-lg font-semibold leading-tight tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h1>
        <nav
          aria-label="Breadcrumb"
          className="mt-0.5 flex min-w-0 items-center gap-1.5 overflow-x-auto whitespace-nowrap text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-1"
        >
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={crumb.label}>
              {idx > 0 && (
                <span className="shrink-0 text-slate-400" aria-hidden="true">
                  /
                </span>
              )}
              {crumb.to ? (
                <motion.span
                  whileTap={{ scale: 0.97, opacity: 0.74 }}
                  transition={IOS_TAP_TRANSITION}
                  style={{ willChange: 'transform, opacity' }}
                  className="inline-flex shrink-0 items-center"
                >
                  <Link to={crumb.to} className="font-medium text-[#24A0ED] hover:underline">
                    {crumb.label}
                  </Link>
                </motion.span>
              ) : (
                <span className="truncate text-slate-500" aria-current="page">
                  {crumb.label}
                </span>
              )}
            </React.Fragment>
          ))}
        </nav>
      </div>
      <AnimatePresence initial={false}>
        {actions && (
          <motion.div
            key="page-header-actions"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            className="flex shrink-0 flex-wrap items-center justify-end gap-2 sm:gap-2.5"
          >
            {actions}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
