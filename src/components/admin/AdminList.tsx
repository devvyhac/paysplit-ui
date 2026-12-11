import type { ReactNode } from 'react';
import { statusLabel } from '../../lib/adminLabels';
import type { useCursorList } from '../../lib/useCursorList';

/** Parts shared by the admin list screens. */

export const control = 'ml-2 rounded-lg border border-[#E4E4E4] bg-white px-3 py-2 text-xs text-slate-800';
export const button =
  'rounded-xl border border-[#E4E4E4] bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';

export function Filter(props: { label: string; value: string; options: readonly string[]; onChange: (value: string) => void }) {
  return (
    <label className="text-xs font-medium text-slate-600">
      {props.label}
      <select className={control} value={props.value} onChange={(event) => props.onChange(event.target.value)}>
        <option value="">All</option>
        {props.options.map((option) => (
          <option key={option} value={option}>{statusLabel(option)}</option>
        ))}
      </select>
    </label>
  );
}

/** A table card with its loading, empty, error and "Load more" states. */
export function ListCard<T>(props: {
  list: ReturnType<typeof useCursorList<T>>;
  headings: string[];
  row: (item: T) => ReactNode;
  emptyText: string;
  loadingText: string;
}) {
  const { items, loading, error, hasMore, loadMore, retry } = props.list;
  return (
    <div className="rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card">
      {!!items?.length && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs text-slate-700">
            <thead className="text-slate-500">
              <tr>
                {props.headings.map((heading) => (
                  <th key={heading} scope="col" className="pb-2 pr-4 font-medium">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>{items.map(props.row)}</tbody>
          </table>
        </div>
      )}
      {items?.length === 0 && !loading && <p className="text-sm text-slate-500">{props.emptyText}</p>}
      {loading && <p role="status" className="py-2 text-sm text-slate-500">{props.loadingText}</p>}
      {error && (
        <div role="alert" className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={retry} className="font-semibold underline">Retry</button>
        </div>
      )}
      {hasMore && !error && (
        <button type="button" className={`mt-3 ${button}`} disabled={loading} onClick={loadMore}>
          Load more
        </button>
      )}
    </div>
  );
}
