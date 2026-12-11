import React, { useEffect, useState } from 'react';
import { IdCard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { useAppState } from '../context/AppStateContext';
import { customerApi, customerError, kycProfilePatch } from '../api/customer';
import type { KycStatus } from '../api/customer';

const fieldClass = 'block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm';
const actionClass = 'rounded-xl bg-[#24A0ED] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50';

function readSelfie(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export const KycOnboardingPage: React.FC = () => {
  const { updateProfile } = useAppState();
  const [status, setStatus] = useState<KycStatus | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [idType, setIdType] = useState<'bvn' | 'nin'>('bvn');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');

  const applyStatus = (result: KycStatus) => {
    setStatus(result);
    setIdentifier('');
    setCode('');
  };

  useEffect(() => {
    let cancelled = false;
    customerApi.getKyc().then((result) => {
      if (!cancelled) {
        setStatus(result);
        if (result.id_type === 'nin' || result.id_type === 'bvn') setIdType(result.id_type);
      }
    }).catch((reason: unknown) => {
      if (!cancelled) setError(customerError(reason, 'Could not load your verification status.'));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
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
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (action === 'submit_code') void request(() => customerApi.submitCode(code.trim()));
    if (needsSelfie) {
      const selfie = new FormData(event.currentTarget).get('selfie');
      if (!(selfie instanceof File) || !selfie.size) return;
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

  return (
    <main className="mx-auto max-w-[1160px] px-4 py-6 sm:px-6">
      <PageHeader title="Complete KYC" breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Onboarding' }]} />
      <section className="mx-auto max-w-2xl space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex items-center gap-3">
          <IdCard className="h-7 w-7 text-[#24A0ED]" />
          <h2 className="text-xl font-semibold">Identity verification</h2>
        </div>
        {status && <p role="status" className="text-sm font-medium capitalize">
          {status.overall_status.replace(/_/g, ' ')}
          {status.identifier_masked && ` · ${status.id_type?.toUpperCase()} ${status.identifier_masked}`}
        </p>}
        {status?.failure_reason && <p className="text-sm text-red-700">{status.failure_reason}</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {loading && <p role="status" className="text-sm">Loading verification…</p>}
        {starting && <Link to="/profile" className="text-sm text-sky-700 underline">Edit country and phone in your profile</Link>}
        {(starting || action === 'submit_code' || action === 'submit_liveness') && (
          <form onSubmit={submit}>
            <fieldset disabled={loading} className="space-y-4">
              {starting && <>
                <label className="block text-sm">ID type
                  <select className={fieldClass} value={idType} onChange={(event) => setIdType(event.target.value === 'nin' ? 'nin' : 'bvn')}>
                    <option value="bvn">BVN</option><option value="nin">NIN</option>
                  </select>
                </label>
                <label className="block text-sm">{idType.toUpperCase()} number
                  <input className={fieldClass} value={identifier} onChange={(event) => setIdentifier(event.target.value)}
                    required inputMode="numeric" pattern="[0-9]{11}" maxLength={11} autoComplete="off" />
                </label>
              </>}
              {action === 'submit_code' && <label className="block text-sm">Verification code
                <input className={fieldClass} value={code} onChange={(event) => setCode(event.target.value)}
                  required minLength={4} maxLength={12} autoComplete="one-time-code" />
              </label>}
              {needsSelfie && <label className="block text-sm">Selfie
                <input key={status?.verification_id ?? ''} className={fieldClass} type="file" name="selfie" accept="image/jpeg,image/png" capture="user" required />
              </label>}
              <p className="text-sm text-slate-700">
                Once your identity is verified, we share your name, email address and phone number with Paystack, our payment partner, to open your salary account.
              </p>
              <button className={actionClass} type="submit">
                {starting ? 'Start verification' : action === 'submit_code' ? 'Submit code' : 'Submit selfie'}
              </button>
            </fieldset>
          </form>
        )}
        {action === 'await_verification' && <p className="text-sm">Your verification is being reviewed.</p>}
        {action === 'complete' && <Link className="text-sm text-sky-700 underline" to="/dashboard">Back to dashboard</Link>}
        {status && !starting && !['submit_code', 'submit_liveness', 'await_verification', 'complete'].includes(status.next_action)
          && <p role="alert" className="text-sm">The next verification step is unavailable. Refresh your status.</p>}
        {action !== 'complete' && <button type="button" disabled={loading} className="text-sm text-sky-700 underline disabled:opacity-50"
          onClick={() => void request(customerApi.getKyc)}>Refresh verification status</button>}
      </section>
    </main>
  );
};

