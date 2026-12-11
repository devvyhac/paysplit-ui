import { useEffect, useState } from 'react';
import { customerError } from '../api/customer';
/**
 * A "Load more" list over a `next_cursor` API. To change filters, remount the component
 * that calls this (give it a `key`).
 */
export function useCursorList(fetchPage, fallbackError) {
    const [request, setRequest] = useState({});
    const [items, setItems] = useState(null);
    const [nextCursor, setNextCursor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError(null);
        fetchPage(request.cursor, controller.signal).then((page) => {
            if (controller.signal.aborted)
                return;
            setItems((previous) => (request.cursor ? [...(previous ?? []), ...page.items] : page.items));
            setNextCursor(page.next_cursor);
            setLoading(false);
        }, (failure) => {
            if (controller.signal.aborted)
                return;
            setError(customerError(failure, fallbackError));
            setLoading(false);
        });
        return () => controller.abort();
        // `fetchPage` is fixed for the life of the component.
    }, [request]);
    return {
        items,
        loading,
        error,
        hasMore: nextCursor !== null,
        loadMore: () => nextCursor && setRequest({ cursor: nextCursor }),
        retry: () => setRequest({ ...request }),
    };
}
