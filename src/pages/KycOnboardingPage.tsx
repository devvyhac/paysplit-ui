import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Camera,
  Check,
  ChevronRight,
  Clock,
  IdCard,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { useAppState } from '../context/AppStateContext';
import { customerApi, customerError, kycProfilePatch } from '../api/customer';
import type { KycStatus } from '../api/customer';

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

const fieldClass =
  'block w-full rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#24A0ED] focus:outline-none focus:ring-2 focus:ring-[#24A0ED]/15 disabled:bg-slate-50 disabled:text-slate-400 sm:px-3 sm:py-2.5';

function readSelfie(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getStatusVisual(status: KycStatus | null) {
  const overall = status?.overall_status ?? '';
  const action = status?.next_action ?? '';

  if (action === 'complete' || overall === 'approved') {
    return {
      step: 3,
      complete: true,
    };
  }
  if (action === 'await_verification' || overall === 'in_review' || overall === 'pending_review') {
    return {
      step: 2,
      complete: false,
    };
  }
  if (action === 'restart_kyc' || overall === 'failed' || overall === 'rejected') {
    return {
      step: 1,
      complete: false,
    };
  }
  if (action === 'submit_code' || action === 'submit_liveness') {
    return {
      step: 2,
      complete: false,
    };
  }
  return {
    step: 1,
    complete: false,
  };
}

const PROGRESS_STEPS = [
  { num: 1, label: 'Identity' },
  { num: 2, label: 'Verification' },
  { num: 3, label: 'Approved' },
];

export const KycOnboardingPage: React.FC = () => {
  const { updateProfile } = useAppState();
  const [status, setStatus] = useState<KycStatus | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [idType, setIdType] = useState<'bvn' | 'nin'>('bvn');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [selfiePreviewUrl, setSelfiePreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const clearSelfie = () => {
    setSelfieFile(null);
    setSelfiePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const applyStatus = (result: KycStatus) => {
    setStatus(result);
    setIdentifier('');
    setCode('');
    clearSelfie();
  };

  useEffect(() => {
    return () => {
      if (selfiePreviewUrl) URL.revokeObjectURL(selfiePreviewUrl);
    };
  }, [selfiePreviewUrl]);

  useEffect(() => {
    let cancelled = false;
    customerApi
      .getKyc()
      .then((result) => {
        if (!cancelled) {
          setStatus(result);
          if (result.id_type === 'nin' || result.id_type === 'bvn') setIdType(result.id_type);
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(customerError(reason, 'Could not load your verification status.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!status) return;
    updateProfile(kycProfilePatch(status));
  }, [status, updateProfile]);

  const request = async (operation: () => Promise<KycStatus>) => {
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      applyStatus(await operation());
    } catch (reason) {
      setError(customerError(reason, 'Could not complete this verification step. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  const action = status?.next_action;
  const starting = action === 'start_kyc' || action === 'restart_kyc';
  const needsSelfie = action === 'submit_liveness' || starting;
  const knownAction =
    starting ||
    action === 'submit_code' ||
    action === 'submit_liveness' ||
    action === 'await_verification' ||
    action === 'complete';
  const visual = getStatusVisual(status);

  const handleSelfieChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0] ?? null;
    if (!picked) {
      clearSelfie();
      return;
    }
    if (picked.size > 2_000_000) {
      setError('Choose a selfie of at most 2 MB.');
      clearSelfie();
      return;
    }
    setError('');
    setSelfieFile(picked);
    setSelfiePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(picked);
    });
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (action === 'submit_code') {
      void request(() => customerApi.submitCode(code.trim()));
      return;
    }
    if (needsSelfie) {
      const formSelfie = new FormData(event.currentTarget).get('selfie');
      const selfie =
        formSelfie instanceof File && formSelfie.size > 0 ? formSelfie : selfieFile;
      if (!(selfie instanceof File) || !selfie.size) {
        setError('Please take or upload a clear selfie to continue.');
        return;
      }
      if (selfie.size > 2_000_000) {
        setError('Choose a selfie of at most 2 MB.');
        return;
      }
      void request(async () => {
        const image = await readSelfie(selfie);
        return starting
          ? customerApi.startKyc(idType, identifier.trim(), image)
          : customerApi.submitLiveness(image);
      });
    }
  };

  const initialLoading = loading && !status;
  const stepViewKey = initialLoading
    ? 'loading'
    : starting
      ? 'start'
      : action ?? 'unknown';

  return (
    <main className="mx-auto max-w-[1160px] px-3.5 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Complete KYC"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Onboarding' }]}
      />

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: IOS_EASE }}
        className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-[#E4E4E4] bg-white shadow-card sm:rounded-3xl"
      >
        {/* Top Ice Summary Header */}
        <div className="ice-card border-x-0 border-t-0 border-b border-[#E5EEF7] p-4 sm:p-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D6ECFC] bg-white text-[#24A0ED] shadow-sm">
              <IdCard className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold tracking-tight text-slate-900 sm:text-xl">
                Identity verification
              </h2>
              <p className="text-xs text-slate-500">
                Required to open your dedicated salary account
              </p>
            </div>
          </div>

          {/* 3-Step Compact Progress Indicator */}
          <div className="mt-3.5 flex items-center gap-1.5" aria-label="KYC progress">
            {PROGRESS_STEPS.map((s, idx) => {
              const done = visual.complete || visual.step > s.num;
              const active = !visual.complete && visual.step === s.num;
              return (
                <div
                  key={s.num}
                  className={`flex items-center gap-1.5 ${idx < PROGRESS_STEPS.length - 1 ? 'min-w-0 flex-1' : 'shrink-0'}`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold transition-colors ${
                      done
                        ? 'bg-emerald-500 text-white'
                        : active
                          ? 'bg-[#24A0ED] text-white'
                          : 'border border-slate-200 bg-white text-slate-400'
                    }`}
                  >
                    {done ? <Check className="h-3 w-3 stroke-[3]" /> : s.num}
                  </span>
                  <span
                    className={`truncate text-[11px] ${
                      done
                        ? 'font-semibold text-emerald-700'
                        : active
                          ? 'font-semibold text-slate-900'
                          : 'font-medium text-slate-400'
                    }`}
                  >
                    {s.label}
                  </span>
                  {idx < PROGRESS_STEPS.length - 1 && (
                    <span
                      className={`h-[2px] flex-1 rounded-full transition-colors ${
                        done ? 'bg-emerald-400' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Card Body */}
        <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
          <AnimatePresence initial={false}>
            {status?.failure_reason && (
              <motion.div
                key="kyc-failure-reason"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: IOS_EASE }}
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <p className="leading-relaxed">{status.failure_reason}</p>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {error && (
              <motion.div
                key="kyc-error"
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: IOS_EASE }}
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <p className="leading-relaxed">{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait" initial={false}>
            {initialLoading ? (
              <motion.div
                key="loading"
                role="status"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: IOS_EASE }}
                className="space-y-3.5"
              >
                <p className="text-xs font-medium text-slate-500">Loading verification…</p>
                <div className="h-11 w-full animate-pulse rounded-xl bg-slate-100" />
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                  <div className="h-11 animate-pulse rounded-xl bg-slate-100 sm:col-span-5" />
                  <div className="h-11 animate-pulse rounded-xl bg-slate-100 sm:col-span-7" />
                </div>
                <div className="h-20 w-full animate-pulse rounded-xl bg-slate-100" />
              </motion.div>
            ) : (
              <motion.div
                key={stepViewKey}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: IOS_EASE }}
                className="space-y-4"
              >
                {starting && (
                  <motion.div
                    whileTap={{ scale: 0.985, opacity: 0.8 }}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                  >
                    <Link
                      to="/profile"
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] px-3.5 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#24A0ED]/40"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <User className="h-4 w-4 shrink-0 text-[#24A0ED]" />
                        <span className="truncate">Edit country and phone in your profile</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#24A0ED]" />
                    </Link>
                  </motion.div>
                )}

                {(starting || action === 'submit_code' || action === 'submit_liveness') && (
                  <form onSubmit={submit}>
                    <fieldset disabled={loading} className="space-y-4">
                      {starting && (
                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12 sm:gap-4">
                          <div className="sm:col-span-5">
                            <span className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs">
                              ID type
                            </span>
                            <div
                              role="group"
                              aria-label="ID type"
                              className="grid grid-cols-2 rounded-xl border border-[#E4E4E4] bg-slate-50 p-1"
                            >
                              {(['bvn', 'nin'] as const).map((option) => {
                                const active = idType === option;
                                return (
                                  <motion.button
                                    key={option}
                                    type="button"
                                    aria-pressed={active}
                                    whileTap={{ scale: 0.97, opacity: 0.76 }}
                                    transition={IOS_TAP_TRANSITION}
                                    style={{ willChange: 'transform, opacity' }}
                                    onClick={() => setIdType(option)}
                                    className={`relative rounded-lg py-2 text-xs font-semibold transition-colors ${
                                      active ? 'text-[#24A0ED]' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    {active && (
                                      <motion.span
                                        layoutId="kyc-id-type-pill"
                                        transition={IOS_SPRING}
                                        className="absolute inset-0 rounded-lg border border-[#E4E4E4] bg-white shadow-sm"
                                      />
                                    )}
                                    <span className="relative z-10">{option.toUpperCase()}</span>
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>

                          <label className="block sm:col-span-7">
                            <span className="mb-1.5 flex items-center justify-between">
                              <span className="text-[13px] font-medium text-slate-700 sm:text-xs">
                                {idType.toUpperCase()} number
                              </span>
                              <span
                                className={`text-[11px] font-semibold tabular-nums ${
                                  identifier.length === 11 ? 'text-emerald-600' : 'text-slate-400'
                                }`}
                              >
                                {identifier.length}/11
                              </span>
                            </span>
                            <input
                              className={`${fieldClass} font-mono tabular-nums placeholder:font-sans`}
                              value={identifier}
                              onChange={(event) =>
                                setIdentifier(event.target.value.replace(/\D/g, '').slice(0, 11))
                              }
                              placeholder={`Enter 11-digit ${idType.toUpperCase()}`}
                              required
                              inputMode="numeric"
                              pattern="[0-9]{11}"
                              maxLength={11}
                              autoComplete="off"
                            />
                          </label>
                        </div>
                      )}

                      {action === 'submit_code' && (
                        <label className="block">
                          <span className="mb-1.5 flex items-center justify-between">
                            <span className="text-[13px] font-medium text-slate-700 sm:text-xs">
                              Verification code
                            </span>
                            <span className="text-[11px] font-medium tabular-nums text-slate-400">
                              {code.length} chars
                            </span>
                          </span>
                          <input
                            className={`${fieldClass} font-mono tracking-widest tabular-nums placeholder:font-sans placeholder:tracking-normal`}
                            value={code}
                            onChange={(event) => setCode(event.target.value)}
                            placeholder="Enter verification code"
                            required
                            minLength={4}
                            maxLength={12}
                            autoComplete="one-time-code"
                          />
                          <span className="mt-1.5 block text-[11px] text-slate-500">
                            Enter the verification code sent to the phone number registered on your ID.
                          </span>
                        </label>
                      )}

                      {needsSelfie && (
                        <div>
                          <span className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs">
                            Selfie
                          </span>
                          <input
                            ref={fileInputRef}
                            key={status?.verification_id ?? ''}
                            id="kyc-selfie-input"
                            type="file"
                            name="selfie"
                            accept="image/jpeg,image/png"
                            capture="user"
                            required={!selfieFile}
                            onChange={handleSelfieChange}
                            className="sr-only"
                          />
                          <AnimatePresence mode="wait" initial={false}>
                            {selfieFile && selfiePreviewUrl ? (
                              <motion.div
                                key="selfie-selected"
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.2, ease: IOS_EASE }}
                                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3"
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <img
                                    src={selfiePreviewUrl}
                                    alt="Selected selfie preview"
                                    className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm"
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold text-slate-900">
                                      {selfieFile.name}
                                    </p>
                                    <p className="text-[11px] font-medium text-emerald-700">
                                      {formatFileSize(selfieFile.size)} · Ready to upload
                                    </p>
                                  </div>
                                </div>
                                <motion.label
                                  htmlFor="kyc-selfie-input"
                                  whileTap={{ scale: 0.97, opacity: 0.74 }}
                                  transition={IOS_TAP_TRANSITION}
                                  style={{ willChange: 'transform, opacity' }}
                                  className="shrink-0 cursor-pointer rounded-lg border border-[#E4E4E4] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  Change
                                </motion.label>
                              </motion.div>
                            ) : (
                              <motion.label
                                key="selfie-empty"
                                htmlFor="kyc-selfie-input"
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.2, ease: IOS_EASE }}
                                whileTap={{ scale: 0.985, opacity: 0.8 }}
                                style={{ willChange: 'transform, opacity' }}
                                className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-[#F8FBFF] px-3.5 py-3.5 text-left transition-colors hover:border-[#24A0ED]/60 hover:bg-[#F4F9FF]"
                              >
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F4FD] text-[#24A0ED]">
                                  <Camera className="h-5 w-5" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[13px] font-semibold text-slate-900">
                                    Take or upload selfie
                                  </span>
                                  <span className="block text-[11px] text-slate-500">
                                    JPEG or PNG · Max 2 MB
                                  </span>
                                </span>
                                <span className="shrink-0 rounded-lg border border-[#D6ECFC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#24A0ED]">
                                  Browse
                                </span>
                              </motion.label>
                            )}
                          </AnimatePresence>
                        </div>
                      )}

                      <div className="flex items-start gap-2.5 rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] p-3 text-xs leading-relaxed text-slate-600">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#24A0ED]" />
                        <p>
                          Once your identity is verified, we share your name, email address and phone
                          number with Paystack, our payment partner, to open your salary account.
                        </p>
                      </div>

                      <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                        <motion.button
                          type="submit"
                          disabled={loading}
                          whileTap={{ scale: 0.97, opacity: 0.76 }}
                          transition={IOS_TAP_TRANSITION}
                          style={{ willChange: 'transform, opacity' }}
                          className="w-full rounded-xl bg-[#24A0ED] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1B8CD4] disabled:opacity-50 sm:w-auto sm:py-2.5"
                        >
                          {loading
                            ? 'Submitting…'
                            : starting
                              ? 'Start verification'
                              : action === 'submit_code'
                                ? 'Submit code'
                                : 'Submit selfie'}
                        </motion.button>

                        <motion.button
                          type="button"
                          disabled={loading}
                          whileTap={{ scale: 0.97, opacity: 0.74 }}
                          transition={IOS_TAP_TRANSITION}
                          style={{ willChange: 'transform, opacity' }}
                          onClick={() => void request(customerApi.getKyc)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E4E4E4] bg-white py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 sm:w-auto sm:border-0 sm:bg-transparent sm:py-1 sm:font-medium sm:text-[#24A0ED] sm:hover:bg-transparent sm:hover:underline"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                          Refresh verification status
                        </motion.button>
                      </div>
                    </fieldset>
                  </form>
                )}

                {action === 'await_verification' && (
                  <div className="space-y-3 rounded-2xl border border-amber-200/80 bg-amber-50/50 p-5 text-center">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.76 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={IOS_SPRING}
                      className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 ring-4 ring-white shadow-sm"
                    >
                      <Clock className="h-6 w-6" />
                    </motion.div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        Verification in review
                      </h3>
                      <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-600">
                        Your verification is being reviewed.
                      </p>
                    </div>
                    <div className="flex justify-center pt-1">
                      <motion.button
                        type="button"
                        disabled={loading}
                        whileTap={{ scale: 0.97, opacity: 0.76 }}
                        transition={IOS_TAP_TRANSITION}
                        style={{ willChange: 'transform, opacity' }}
                        onClick={() => void request(customerApi.getKyc)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1B8CD4] disabled:opacity-50 sm:w-auto sm:py-2.5"
                      >
                        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh verification status
                      </motion.button>
                    </div>
                  </div>
                )}

                {action === 'complete' && (
                  <div className="space-y-3.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-5 text-center">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.72 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={IOS_SPRING}
                      className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#020810] via-[#0C3B5E] to-[#24A0ED] text-white ring-4 ring-white shadow-md"
                    >
                      <Check className="h-7 w-7 stroke-[2.5]" />
                    </motion.div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">Identity verified</h3>
                      <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-600">
                        Your identity has been confirmed and your PaySplit account is ready for
                        salary splits and payouts.
                      </p>
                    </div>
                    <div className="flex justify-center pt-1">
                      <motion.div
                        whileTap={{ scale: 0.97, opacity: 0.76 }}
                        transition={IOS_TAP_TRANSITION}
                        style={{ willChange: 'transform, opacity' }}
                        className="w-full sm:w-auto"
                      >
                        <Link
                          to="/dashboard"
                          className="inline-flex w-full items-center justify-center rounded-xl bg-[#24A0ED] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1B8CD4] sm:w-auto sm:py-2.5"
                        >
                          Back to dashboard
                        </Link>
                      </motion.div>
                    </div>
                  </div>
                )}

                {status && !knownAction && (
                  <div className="space-y-3">
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <p className="leading-relaxed">
                        The next verification step is unavailable. Refresh your status.
                      </p>
                    </div>
                    <motion.button
                      type="button"
                      disabled={loading}
                      whileTap={{ scale: 0.97, opacity: 0.76 }}
                      transition={IOS_TAP_TRANSITION}
                      style={{ willChange: 'transform, opacity' }}
                      onClick={() => void request(customerApi.getKyc)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E4E4E4] bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                      Refresh verification status
                    </motion.button>
                  </div>
                )}

                {!status && !initialLoading && (
                  <motion.button
                    type="button"
                    disabled={loading}
                    whileTap={{ scale: 0.97, opacity: 0.76 }}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={() => void request(customerApi.getKyc)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1B8CD4] disabled:opacity-50 sm:w-auto sm:py-2.5"
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh verification status
                  </motion.button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.section>
    </main>
  );
};
