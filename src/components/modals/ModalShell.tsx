import { AnimatePresence, motion } from 'framer-motion';
import { Check, CircleX } from 'lucide-react';
import React, { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';

export interface ModalSuccessState {
  title: string;
  message: string;
  secondaryLabel?: string;
  onSecondary?: () => void;
  primaryLabel?: string;
  onPrimary?: () => void;
}

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  successState?: ModalSuccessState | null;
  children: React.ReactNode;
}

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

const SM_MAX_WIDTH_MAP: Record<string, string> = {
  'max-w-sm': 'sm:max-w-sm',
  'max-w-md': 'sm:max-w-md',
  'max-w-lg': 'sm:max-w-lg',
  'max-w-xl': 'sm:max-w-xl',
  'max-w-2xl': 'sm:max-w-2xl',
  'max-w-3xl': 'sm:max-w-3xl',
};

function useIsSmUp(): boolean {
  const [isSmUp, setIsSmUp] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
    return window.matchMedia('(min-width: 640px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = (e: MediaQueryListEvent) => setIsSmUp(e.matches);
    setIsSmUp(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isSmUp;
}

/**
 * Shared responsive modal container:
 * - Mobile (< 640px): full-width portaled iOS bottom sheet (rounded-t-[28px])
 * - Tablet / Desktop (640px+): centered dialog (rounded-[28px]) honoring maxWidthClass
 * - Supports a built-in sunburst successState view for creation flows.
 */
export const ModalShell: React.FC<ModalShellProps> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  successState,
  children,
}) => {
  const isSmUp = useIsSmUp();
  const uid = useId();
  const titleId = `modal-title-${uid}`;
  const subtitleId = `modal-subtitle-${uid}`;
  const waveFadeId = `modal-wave-fade-${uid}`;
  const ribbon1Id = `modal-ribbon-1-${uid}`;
  const ribbon2Id = `modal-ribbon-2-${uid}`;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (typeof document === 'undefined') return null;

  const isSuccess = Boolean(successState);
  const desktopWidthClass = isSuccess
    ? 'sm:max-w-[420px]'
    : (SM_MAX_WIDTH_MAP[maxWidthClass] ?? maxWidthClass);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: IOS_EASE }}
          className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden p-0 sm:items-center sm:p-4"
          onClick={onClose}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-3 bg-black/60 backdrop-blur-[2px] sm:bg-black/55"
          />
          <motion.div
            key={isSmUp ? 'modal-dialog' : 'modal-sheet'}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={!isSuccess && subtitle ? subtitleId : undefined}
            initial={isSmUp ? { opacity: 0, scale: 0.96, y: 12 } : { y: '100%' }}
            animate={isSmUp ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={isSmUp ? { opacity: 0, scale: 0.96, y: 8 } : { y: '100%' }}
            transition={IOS_SPRING}
            style={{ willChange: 'transform, opacity' }}
            className={`relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-modal sm:max-h-[88vh] sm:rounded-[28px] sm:border sm:border-[#E4E4E4] ${desktopWidthClass}`}
            onClick={(e) => e.stopPropagation()}
          >
            <AnimatePresence mode="wait" initial={false}>
              {successState ? (
                <motion.div
                  key="modal-success"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: IOS_EASE }}
                  className="relative overflow-y-auto overscroll-contain px-5 pt-11 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-6 sm:pb-6"
                >
                  {/* Radial Sunburst Rays */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[250px]"
                    style={{
                      background:
                        'repeating-conic-gradient(from -10deg at 50% 42%, rgba(226, 232, 240, 0.45) 0deg 16deg, transparent 16deg 32deg)',
                      WebkitMaskImage:
                        'radial-gradient(circle at 50% 42%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.55) 45%, transparent 76%)',
                      maskImage:
                        'radial-gradient(circle at 50% 42%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.55) 45%, transparent 76%)',
                    }}
                  />

                  {/* Gradient Checkmark Badge */}
                  <div className="relative z-10 flex justify-center">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.72 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={IOS_SPRING}
                      className="flex h-[84px] w-[84px] items-center justify-center rounded-full shadow-sm ring-[5px] ring-white"
                      style={{
                        background: 'linear-gradient(180deg, #020810 0%, #0C3B5E 48%, #24A0ED 100%)',
                        willChange: 'transform, opacity',
                      }}
                    >
                      <Check className="h-10 w-10 text-white" strokeWidth={3.4} />
                    </motion.div>
                  </div>

                  {/* Success Copy */}
                  <div className="relative z-10 mt-8">
                    <h2 id={titleId} className="text-[20px] font-bold tracking-tight text-[#1E293B]">
                      {successState.title}
                    </h2>
                    <p className="mt-1.5 text-[13.5px] text-slate-500">{successState.message}</p>
                  </div>

                  {/* Two-Button Footer */}
                  <div className="relative z-10 mt-8 grid grid-cols-2 gap-3">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97, opacity: 0.74 }}
                      transition={IOS_TAP_TRANSITION}
                      style={{ willChange: 'transform, opacity' }}
                      onClick={successState.onSecondary ?? onClose}
                      className="rounded-xl border border-[#D6ECFC] bg-white py-3 text-sm font-medium text-[#24A0ED] transition-colors hover:bg-[#F4F9FF]"
                    >
                      {successState.secondaryLabel ?? 'Close'}
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97, opacity: 0.78 }}
                      transition={IOS_TAP_TRANSITION}
                      style={{ willChange: 'transform, opacity' }}
                      onClick={successState.onPrimary ?? onClose}
                      className="rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4]"
                    >
                      {successState.primaryLabel ?? 'Go Home'}
                    </motion.button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="modal-content"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: IOS_EASE }}
                  className="flex min-h-0 flex-1 flex-col"
                >
                  {/* Soft Curved Wave Header */}
                  <div className="relative shrink-0 overflow-hidden px-12 pb-3 pt-10 text-center">
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      viewBox="0 0 400 104"
                      preserveAspectRatio="none"
                      fill="none"
                    >
                      <defs>
                        <linearGradient id={waveFadeId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#E5E7EB" stopOpacity="0.72" />
                          <stop offset="68%" stopColor="#F1F5F9" stopOpacity="0.32" />
                          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id={ribbon1Id} x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#D1D5DB" stopOpacity="0.58" />
                          <stop offset="100%" stopColor="#F8FAFC" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id={ribbon2Id} x1="1" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#CBD5E1" stopOpacity="0.52" />
                          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <rect width="400" height="104" fill={`url(#${waveFadeId})`} />
                      <path
                        d="M-20 42 C 55 -8, 130 -4, 212 4"
                        stroke={`url(#${ribbon1Id})`}
                        strokeWidth="24"
                        strokeLinecap="round"
                      />
                      <path
                        d="M108 32 C 195 26, 285 28, 375 18"
                        stroke={`url(#${ribbon1Id})`}
                        strokeWidth="18"
                        strokeLinecap="round"
                      />
                      <path
                        d="M235 -2 C 295 8, 345 24, 415 56"
                        stroke={`url(#${ribbon2Id})`}
                        strokeWidth="22"
                        strokeLinecap="round"
                      />
                      <path
                        d="M-15 88 C 35 58, 72 52, 92 50"
                        stroke={`url(#${ribbon1Id})`}
                        strokeWidth="20"
                        strokeLinecap="round"
                      />
                    </svg>

                    <motion.button
                      type="button"
                      onClick={onClose}
                      aria-label="Close modal"
                      whileTap={{ scale: 0.97, opacity: 0.74 }}
                      transition={IOS_TAP_TRANSITION}
                      style={{ willChange: 'transform, opacity' }}
                      className="absolute right-3.5 top-3.5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-slate-700 backdrop-blur-sm transition-colors hover:bg-white hover:text-slate-900"
                    >
                      <CircleX className="h-6 w-6" strokeWidth={1.7} />
                    </motion.button>

                    <h2
                      id={titleId}
                      className="relative z-10 text-[18px] font-semibold tracking-tight text-[#061523]"
                    >
                      {title}
                    </h2>
                    {subtitle && (
                      <p id={subtitleId} className="relative z-10 mt-1 text-xs text-slate-500">
                        {subtitle}
                      </p>
                    )}
                  </div>

                  {/* Scrollable Body */}
                  <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-6 sm:pb-6 sm:[scrollbar-width:auto]">
                    {children}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
