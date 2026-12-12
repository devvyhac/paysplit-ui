import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DataExportCard } from '../components/DataExportCard';
import { PageHeader } from '../components/layout/PageHeader';
import { ChangePasswordModal } from '../components/modals/ChangePasswordModal';
import { SalaryAccountDetails } from '../components/SalaryAccountDetails';
import { WalletCompactRow } from '../components/WalletCardTile';
import { useAppState } from '../context/AppStateContext';
import { customerApi, customerError } from '../api/customer';
import type { Customer } from '../api/customer';

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_TAP = { scale: 0.97, opacity: 0.76 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

const DAYS_OF_MONTH = Array.from({ length: 31 }, (_, index) => index + 1);

export const ProfileSettingsPage: React.FC = () => {
  const { state, updateProfile } = useAppState();
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState(state.user.firstName);
  const [lastName, setLastName] = useState(state.user.lastName);
  const [email, setEmail] = useState(state.user.email);
  const [phone, setPhone] = useState(state.user.phone);
  const [payday, setPayday] = useState<number | null>(state.user.expectedPaydayDay);
  const [country, setCountry] = useState('NG');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [savedBanner, setSavedBanner] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [paydayOpen, setPaydayOpen] = useState(false);
  const paydayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setProfileError('');
    customerApi.get().then((data) => {
      if (!cancelled) setCustomer(data);
    }).catch((error: unknown) => {
      if (!cancelled) setProfileError(customerError(error, 'Could not load your profile.'));
    });
    return () => { cancelled = true; };
  }, [loadAttempt]);

  useEffect(() => {
    if (!customer) return;
    setFirstName(customer.first_name);
    setLastName(customer.last_name);
    setEmail(customer.email);
    setPhone(customer.profile?.phone ?? '');
    setCountry(customer.profile?.country ?? 'NG');
    setPayday(customer.profile?.expected_salary_day ?? null);
  }, [customer]);

  useEffect(() => {
    if (!paydayOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (paydayRef.current && !paydayRef.current.contains(event.target as Node)) {
        setPaydayOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setPaydayOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [paydayOpen]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setSavedBanner(false);
    setPaydayOpen(false);
    if (saving || !customer) return;
    setSaving(true);
    let profileSaved = false;
    try {
      const profile = await customerApi.saveProfile({
        country: country.trim(), phone: phone.trim(), expected_salary_day: payday,
      });
      profileSaved = true;
      setPhone(profile.phone);
      setCountry(profile.country);
      setPayday(profile.expected_salary_day);
      updateProfile({
        phone: profile.phone,
        expectedPaydayDay: profile.expected_salary_day,
        nextSalaryDate: profile.next_expected_salary_date,
      });
      const updated = firstName.trim() === customer.first_name && lastName.trim() === customer.last_name
        ? customer
        : await customerApi.saveNames(firstName.trim(), lastName.trim());
      setCustomer({ ...updated, profile });
      updateProfile({ firstName: updated.first_name, lastName: updated.last_name });
      setSavedBanner(true);
    } catch (error) {
      const message = customerError(error, 'Could not save your profile.');
      setProfileError(profileSaved ? `Contact details saved. Name update failed. ${message}` : message);
    } finally {
      setSaving(false);
    }
  };

  const initials = `${state.user.firstName?.[0] ?? 'P'}${state.user.lastName?.[0] ?? 'C'}`.toUpperCase();
  const isVerified = state.user.kycStatus === 'VERIFIED';
  const formDisabled = saving || !customer;

  return (
    <main className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Profile & Setting"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Profile & Setting' }]}
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: IOS_EASE }}
        className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12"
      >
        {/* Left Column matching Profile & Setting.svg */}
        <div className="space-y-4 sm:space-y-5 lg:col-span-4">
          <div className="ice-card rounded-2xl p-4 sm:rounded-3xl sm:p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-900 text-base font-bold text-white sm:h-14 sm:w-14 sm:text-lg">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                    {state.user.firstName} {state.user.lastName}
                  </h2>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      isVerified
                        ? 'border-emerald-200/70 bg-emerald-50 text-emerald-700'
                        : 'border-amber-200/70 bg-amber-50 text-amber-700'
                    }`}
                  >
                    {isVerified ? 'Verified' : 'KYC Pending'}
                  </span>
                </div>
                {state.user.kycTier && (
                  <p className="mt-0.5 truncate text-xs text-slate-500">KYC tier: {state.user.kycTier}</p>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-[#E5EEF7] pt-3.5 text-xs sm:mt-5 sm:space-y-2.5 sm:border-t-0 sm:pt-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Member since:</span>
                <span className="font-medium text-slate-900 tabular-nums">{state.user.memberSince}</span>
              </div>
            </div>
          </div>

          <section
            aria-labelledby="account-details-heading"
            className="rounded-2xl border border-[#E4E4E4] bg-[#F7F7F7] p-2 shadow-card sm:rounded-3xl"
          >
            <h2
              id="account-details-heading"
              className="px-3 pb-2.5 pt-2 text-[15px] font-medium text-slate-900 sm:px-5 sm:pb-3 sm:pt-2.5 sm:text-base"
            >
              Account Details
            </h2>
            <div className="rounded-2xl border border-[#E4E4E4] bg-white p-3.5 sm:rounded-[20px]">
              <SalaryAccountDetails key={state.user.id} inline />
            </div>

            <h3 className="mb-2.5 mt-4 px-3 text-[15px] font-medium text-slate-900 sm:mb-3 sm:mt-5 sm:px-5 sm:text-base">
              Wallets
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {state.wallets.length === 0 ? (
                <p className="px-3 pb-2 text-xs text-slate-500 sm:px-5">No wallets created yet.</p>
              ) : (
                state.wallets.map((w) => (
                  <WalletCompactRow
                    key={w.id}
                    wallet={w}
                    onClick={() => navigate(`/destinations/wallet/${w.id}`)}
                  />
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-4 sm:space-y-5 lg:col-span-8">
          <form
            onSubmit={handleSaveProfile}
            className="space-y-5 rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:space-y-6 sm:rounded-3xl sm:p-6"
          >
            <AnimatePresence initial={false}>
              {profileError && (
                <motion.div
                  key="profile-error"
                  initial={{ opacity: 0, height: 0, y: -4 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: IOS_EASE }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5">
                    <p role="alert" className="text-xs font-medium text-rose-700 sm:text-sm">
                      {profileError}
                    </p>
                    {!customer && (
                      <motion.button
                        type="button"
                        whileTap={IOS_TAP}
                        transition={IOS_TAP_TRANSITION}
                        style={{ willChange: 'transform, opacity' }}
                        onClick={() => setLoadAttempt((value) => value + 1)}
                        className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
                      >
                        Retry loading profile
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence initial={false}>
              {!customer && !profileError && (
                <motion.div
                  key="profile-loading"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: IOS_EASE }}
                  className="overflow-hidden"
                >
                  <div className="flex items-center gap-2 rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] px-3.5 py-2.5 text-xs font-medium text-slate-600">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#24A0ED]" />
                    <p role="status">Loading profile…</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <fieldset disabled={formDisabled} className="space-y-5 sm:space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Personal details</h3>
                <div className="mt-3.5 grid grid-cols-12 gap-3 sm:grid-cols-2 sm:gap-3.5">
                  <div className="col-span-6 sm:col-span-1">
                    <label className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:mb-1 sm:text-xs sm:font-normal sm:text-slate-600">
                      First name
                    </label>
                    <input
                      type="text"
                      aria-label="First name"
                      value={firstName}
                      required
                      onChange={(e) => {
                        setFirstName(e.target.value);
                        if (savedBanner) setSavedBanner(false);
                      }}
                      className="w-full rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none disabled:opacity-60 sm:px-3 sm:py-2.5"
                    />
                  </div>
                  <div className="col-span-6 sm:col-span-1">
                    <label className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:mb-1 sm:text-xs sm:font-normal sm:text-slate-600">
                      Last name
                    </label>
                    <input
                      type="text"
                      aria-label="Last name"
                      value={lastName}
                      required
                      onChange={(e) => {
                        setLastName(e.target.value);
                        if (savedBanner) setSavedBanner(false);
                      }}
                      className="w-full rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none disabled:opacity-60 sm:px-3 sm:py-2.5"
                    />
                  </div>
                  <div className="col-span-12 sm:col-span-1">
                    <label className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:mb-1 sm:text-xs sm:font-normal sm:text-slate-600">
                      Email address
                    </label>
                    <input
                      type="email"
                      aria-label="Email address"
                      value={email}
                      readOnly
                      className="w-full cursor-not-allowed rounded-xl border border-[#E4E4E4] bg-slate-50/80 px-3.5 py-3 text-sm text-slate-500 focus:outline-none sm:px-3 sm:py-2.5"
                    />
                  </div>
                  <div className="col-span-8 sm:col-span-1">
                    <label className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:mb-1 sm:text-xs sm:font-normal sm:text-slate-600">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      aria-label="Phone number"
                      value={phone}
                      required
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (savedBanner) setSavedBanner(false);
                      }}
                      className="w-full rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-3 text-sm text-slate-900 tabular-nums focus:border-[#24A0ED] focus:outline-none disabled:opacity-60 sm:px-3 sm:py-2.5"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-1">
                    <label className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:mb-1 sm:text-xs sm:font-normal sm:text-slate-600">
                      <span className="sm:hidden">Country</span>
                      <span className="hidden sm:inline">Country code</span>
                    </label>
                    <input
                      type="text"
                      aria-label="Country code"
                      required
                      minLength={2}
                      maxLength={2}
                      value={country}
                      onChange={(event) => {
                        setCountry(event.target.value.toUpperCase());
                        if (savedBanner) setSavedBanner(false);
                      }}
                      className="w-full rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-3 text-sm uppercase text-slate-900 focus:border-[#24A0ED] focus:outline-none disabled:opacity-60 sm:px-3 sm:py-2.5"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="text-sm font-semibold text-slate-900">Salary Schedule</h3>
                <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div ref={paydayRef} className="relative">
                    <label className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:mb-1 sm:text-xs sm:font-normal sm:text-slate-600">
                      Expected Payday Day of Month
                    </label>
                    <motion.button
                      type="button"
                      aria-label="Expected payday"
                      aria-haspopup="listbox"
                      aria-expanded={paydayOpen}
                      disabled={formDisabled}
                      whileTap={formDisabled ? undefined : IOS_TAP}
                      transition={IOS_TAP_TRANSITION}
                      style={{ willChange: 'transform, opacity' }}
                      onClick={() => setPaydayOpen((open) => !open)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-3 text-left text-sm transition-colors focus:border-[#24A0ED] focus:outline-none disabled:opacity-60 sm:px-3 sm:py-2.5"
                    >
                      <span className={`truncate ${payday ? 'text-slate-900' : 'text-slate-400'}`}>
                        {payday ? `Day ${payday} of every month` : 'Select day'}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                          paydayOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </motion.button>

                    <AnimatePresence>
                      {paydayOpen && (
                        <motion.div
                          role="listbox"
                          aria-label="Expected payday options"
                          initial={{ opacity: 0, y: -6, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -6, scale: 0.96 }}
                          transition={IOS_SPRING}
                          style={{ transformOrigin: 'top left', willChange: 'transform, opacity' }}
                          className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-2xl border border-[#E4E4E4] bg-white p-3 shadow-modal"
                        >
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-slate-500">Select day of month</span>
                            <motion.button
                              type="button"
                              whileTap={IOS_TAP}
                              transition={IOS_TAP_TRANSITION}
                              style={{ willChange: 'transform, opacity' }}
                              onClick={() => {
                                setPayday(null);
                                setPaydayOpen(false);
                                if (savedBanner) setSavedBanner(false);
                              }}
                              className="text-[11px] font-medium text-slate-400 transition-colors hover:text-slate-700"
                            >
                              Clear
                            </motion.button>
                          </div>
                          <div className="grid grid-cols-7 gap-1">
                            {DAYS_OF_MONTH.map((d) => {
                              const active = payday === d;
                              return (
                                <motion.button
                                  key={d}
                                  type="button"
                                  role="option"
                                  aria-selected={active}
                                  whileTap={IOS_TAP}
                                  transition={IOS_TAP_TRANSITION}
                                  style={{ willChange: 'transform, opacity' }}
                                  onClick={() => {
                                    setPayday(d);
                                    setPaydayOpen(false);
                                    if (savedBanner) setSavedBanner(false);
                                  }}
                                  className={`flex h-8 items-center justify-center rounded-lg text-xs tabular-nums transition-colors ${
                                    active
                                      ? 'bg-[#24A0ED] font-semibold text-white'
                                      : 'font-medium text-slate-700 hover:bg-[#F4F9FF] hover:text-[#24A0ED]'
                                  }`}
                                >
                                  {d}
                                </motion.button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-h-[1rem]">
                  <AnimatePresence initial={false}>
                    {savedBanner && (
                      <motion.span
                        key="saved-banner"
                        role="status"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2, ease: IOS_EASE }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Profile saved.
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <motion.button
                  type="submit"
                  disabled={formDisabled}
                  whileTap={formDisabled ? undefined : { scale: 0.97, opacity: 0.78 }}
                  transition={IOS_TAP_TRANSITION}
                  style={{ willChange: 'transform, opacity' }}
                  className="w-full rounded-xl bg-[#24A0ED] px-5 py-3 text-[13px] font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:opacity-50 sm:w-auto sm:py-2.5 sm:text-xs"
                >
                  {saving ? 'Saving…' : 'Save Changes'}
                </motion.button>
              </div>
            </fieldset>
          </form>

          {/* Security */}
          <div className="rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:rounded-3xl sm:p-6">
            <h3 className="text-sm font-semibold text-slate-900">Security</h3>
            <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-[#E4E4E4] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900">Password</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Update your password to keep your account protected.
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97, opacity: 0.74 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={() => setPasswordModalOpen(true)}
                className="w-full rounded-xl border border-[#24A0ED] px-4 py-2.5 text-[13px] font-semibold text-[#24A0ED] transition-colors hover:bg-[#F4F9FF] disabled:opacity-50 sm:w-auto sm:shrink-0 sm:py-2 sm:text-xs"
              >
                Change password
              </motion.button>
            </div>
          </div>

          <DataExportCard />
        </div>
      </motion.div>

      <ChangePasswordModal open={passwordModalOpen} onClose={() => setPasswordModalOpen(false)} />
    </main>
  );
};
