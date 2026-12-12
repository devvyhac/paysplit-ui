import { isAxiosError, isCancel } from 'axios';
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Download, Loader2 } from 'lucide-react';
import { customerApi, customerError } from '../api/customer';
import { downloadFile } from '../lib/downloadFile';

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

function exportError(error: unknown): string {
  if (isAxiosError<{ error?: { details?: { retry_after_seconds?: number } } }>(error) && error.response?.status === 429) {
    const seconds = Number(
      error.response.data?.error?.details?.retry_after_seconds ?? error.response.headers['retry-after'],
    );
    const when = seconds > 0 ? `in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}` : 'in a minute';
    return `Too many export requests. Try again ${when}.`;
  }
  return customerError(error, 'Could not export your data. Please try again.');
}

export const DataExportCard: React.FC = () => {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    setError('');
    setDone(false);
    try {
      const data = await customerApi.exportData();
      // The API's Content-Disposition is not exposed through CORS, so the name is set here.
      downloadFile(
        JSON.stringify(data, null, 2),
        'application/json',
        `paysplit-export-${data.generated_at.slice(0, 10)}.json`,
      );
      setDone(true);
    } catch (failure) {
      if (!isCancel(failure)) setError(exportError(failure));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:rounded-3xl sm:p-6">
      <h3 className="text-sm font-semibold text-slate-900">Your data</h3>
      <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-[#E4E4E4] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-900">Download a copy</p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            Profile, accounts, destinations, rules and transactions as a JSON file. Account numbers are masked.
          </p>
        </div>
        <motion.button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          whileTap={exporting ? undefined : { scale: 0.97, opacity: 0.74 }}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#24A0ED] px-4 py-2.5 text-[13px] font-semibold text-[#24A0ED] transition-colors hover:bg-[#F4F9FF] disabled:opacity-50 sm:w-auto sm:shrink-0 sm:py-2 sm:text-xs"
        >
          {exporting
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            : <Download className="h-3.5 w-3.5" aria-hidden="true" />}
          {exporting ? 'Preparing…' : 'Export my data'}
        </motion.button>
      </div>
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            key="export-error"
            role="alert"
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.2, ease: IOS_EASE }}
            className="mt-2.5 overflow-hidden text-xs font-medium text-rose-600"
          >
            {error}
          </motion.p>
        )}
        {done && (
          <motion.p
            key="export-done"
            role="status"
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.2, ease: IOS_EASE }}
            className="mt-2.5 inline-flex items-center gap-1.5 overflow-hidden text-xs font-medium text-emerald-600"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Export downloaded.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};
