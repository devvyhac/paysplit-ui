import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataExportCard } from '../components/DataExportCard';
import { PageHeader } from '../components/layout/PageHeader';
import { ChangePasswordModal } from '../components/modals/ChangePasswordModal';
import { SalaryAccountDetails } from '../components/SalaryAccountDetails';
import { WalletCompactRow } from '../components/WalletCardTile';
import { useAppState } from '../context/AppStateContext';
import { customerApi, customerError } from '../api/customer';
import type { Customer } from '../api/customer';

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

  const [savedBanner, setSavedBanner] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setSavedBanner(false);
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

  return (
    <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6">
      <PageHeader
        title="Profile & Setting"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Profile & Setting' }]}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column matching Profile & Setting.svg */}
        <div className="space-y-5 lg:col-span-4">
          <div className="ice-card rounded-3xl p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-lg font-bold text-white">
                {initials}
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {state.user.firstName} {state.user.lastName}
                </h2>
                <p className="text-xs text-slate-500">{state.user.kycTier ? `KYC tier: ${state.user.kycTier}` : ''}</p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Member since:</span>
                <span className="font-medium text-slate-900">{state.user.memberSince}</span>
              </div>
            </div>

            {state.user.kycStatus !== 'VERIFIED' && (
              <button
                type="button"
                onClick={() => navigate('/kyc')}
                className="mt-5 w-full rounded-xl bg-[#24A0ED] py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4]"
              >
                Complete KYC Verification
              </button>
            )}
          </div>

          <section aria-labelledby="account-details-heading" className="rounded-3xl border border-[#E4E4E4] bg-[#F7F7F7] p-2 shadow-card">
            <h2 id="account-details-heading" className="px-5 pb-3 pt-2.5 text-base font-medium text-slate-900">
              Account Details
            </h2>
            <div className="rounded-[20px] border border-[#E4E4E4] bg-white p-3.5">
              <SalaryAccountDetails key={state.user.id} inline />
            </div>

            <h3 className="mb-3 mt-5 px-5 text-base font-medium text-slate-900">Wallets</h3>
            <div className="space-y-2">
              {state.wallets.length === 0 ? (
                <p className="text-xs text-slate-500">No wallets created yet.</p>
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
        <div className="space-y-5 lg:col-span-8">
          <form onSubmit={handleSaveProfile} className="rounded-3xl border border-[#E4E4E4] bg-white p-6 shadow-card space-y-6">
            {profileError && <p role="alert" className="text-sm text-red-700">{profileError}</p>}
            {!customer && (profileError
              ? <button type="button" onClick={() => setLoadAttempt((value) => value + 1)}>Retry loading profile</button>
              : <p role="status">Loading profile…</p>)}
            <fieldset disabled={saving || !customer} className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Personal details</h3>
              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-600">First name</label>
                  <input
                    type="text"
                    aria-label="First name"
                    value={firstName}
                    required
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm focus:border-[#24A0ED] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-600">Last name</label>
                  <input
                    type="text"
                    aria-label="Last name"
                    value={lastName}
                    required
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm focus:border-[#24A0ED] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-600">Email address</label>
                  <input
                    type="email"
                    aria-label="Email address"
                    value={email}
                    readOnly
                    className="w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm focus:border-[#24A0ED] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-600">Phone Number</label>
                  <input
                    type="tel"
                    aria-label="Phone number"
                    value={phone}
                    required
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm focus:border-[#24A0ED] focus:outline-none"
                  />
                </div>
                <label className="block text-xs text-slate-600">
                  Country code
                  <input required minLength={2} maxLength={2} value={country}
                    onChange={(event) => setCountry(event.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                </label>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <h3 className="text-sm font-semibold text-slate-900">Salary Schedule</h3>
              <div className="mt-3.5 space-y-3.5">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-slate-600">Expected Payday Day of Month</label>
                    <select
                      aria-label="Expected payday"
                      value={payday ?? ''}
                      onChange={(e) => setPayday(e.target.value ? Number(e.target.value) : null)}
                      className="w-full rounded-xl border border-[#E4E4E4] bg-white px-3 py-2.5 text-sm focus:border-[#24A0ED] focus:outline-none"
                    >
                      <option value="">Select day</option>
                      {Array.from({ length: 31 }, (_, index) => index + 1).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              {savedBanner ? (
                <span role="status" className="text-xs font-medium text-emerald-600">Profile saved.</span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="rounded-xl bg-[#24A0ED] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4]"
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
            </fieldset>
          </form>

          {/* Security */}
          <div className="rounded-3xl border border-[#E4E4E4] bg-white p-6 shadow-card">
            <h3 className="text-sm font-semibold text-slate-900">Security</h3>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4E4E4] p-4">
              <div>
                <p className="text-xs font-semibold text-slate-900">Password</p>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(true)}
                className="rounded-xl border border-[#24A0ED] px-4 py-2 text-xs font-semibold text-[#24A0ED] hover:bg-[#F4F9FF] disabled:opacity-50"
              >
                Change password
              </button>
            </div>
          </div>

          <DataExportCard />
        </div>
      </div>

      {passwordModalOpen && <ChangePasswordModal onClose={() => setPasswordModalOpen(false)} />}
    </main>
  );
};
