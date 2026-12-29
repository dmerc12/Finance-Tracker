import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Params passed to the fetcher. The fetcher is responsible for translating
 * these into query params on the wire - this hook doesn't know about URL shape
 * or backend conventions.
 */
export interface TableFetcherParams {
    page: number;
    filters: Record<string, string>;
    /** Aborted when a newer fetch starts or the hook unmounts. */
    signal: AbortSignal;
}

export interface TableFetchResult<T> {
    items: T[];
    totalCount: number;
    totalPages: number;
}

export type TableFetcher<T> = (params: TableFetcherParams) => Promise<TableFetchResult<T>>;

export interface UseTableOptions<T> {
    fetcher: TableFetcher<T>;
    /**
     * Starting filter state.
     * Captured on mount for {@code resetFilters} -
     * later changes to this prop are ignored (the "initial" is genuinely initial).
     */
    initialFilters?: Record<string, string>;
}

/**
 * Return shape is designed to spread directly into tables -
 * the prop names match exactly so a page can write
 * {@code <CrudTable {...useTable(...)} columns={...} />}.
 * {@code resetFilters} is not a BaseTable prop;
 * JSX spread ignores excess properties, so it rides along harmlessly.
 */
export interface UseTableReturn<T> {
    data: T[];
    isLoading: boolean;
    error: string | null;
    onRetry: () => void;
    pagination: {
        page: number;
        totalPages: number;
        onPageChange: (page: number) => void;
    };
    totalCount: number;
    filters: Record<string, string>;
    updateFilter: (key: string, value: string) => void;
    resetFilters: () => void;
}

export default function useTable<T>({
    fetcher,
    initialFilters,
}: UseTableOptions<T>): UseTableReturn<T> {
    const [data, setData] = useState<T[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [totalCount, setTotalCount] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [page, setPage] = useState(1);
    const [filters, setFilters] = useState<Record<string, string>>(() => initialFilters ?? {});
    // Bumped by onRetry to re-run the fetch effect with the same page+filters.
    const [refetchKey, setRefetchKey] = useState(0);

    // Capture the mount-time filters for resetFilters -
    // the "initial" value is genuinely initial even if the initialFilters prop changes later.
    const initialFiltersRef = useRef(filters);

    // Latest-fetcher ref: avoids refetch loops when the page passes an inline closure
    // (new identity per render).
    // Assigning in an effect rather than during render keeps React concurrent-mode happy.
    const fetcherRef = useRef(fetcher);
    useEffect(() => {
        fetcherRef.current = fetcher;
    }, [fetcher]);

    // Request-id guard for stale-response ordering.
    const requestIdRef = useRef(0);

    useEffect(() => {
        const myId = ++requestIdRef.current;
        const controller = new AbortController();
        // react-hooks/set-state-in-effect fires on synchronous setState in an effect body,
        // assuming it's derived state synced from deps.
        // isLoading and error here are imperative "request is starting" signals -
        // not derivable from page/filters.
        // Disabled locally for these two calls;
        // the async setStates in the try/catch block below are not flagged
        // (they run in a microtask after the fetcher resolves).
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIsLoading(true);
        setError(null);
        (async () => {
            try {
                const result = await fetcherRef.current({
                    page,
                    filters,
                    signal: controller.signal,
                });
                if (myId !== requestIdRef.current) return; // stale
                setData(result.items);
                setTotalCount(result.totalCount);
                setTotalPages(result.totalPages);
                setIsLoading(false);
            } catch (error) {
                if (myId !== requestIdRef.current) return; // stale
                if (controller.signal.aborted) return; // aborted
                const message = error instanceof Error ? error.message : 'Failed to load';
                setError(message);
                setIsLoading(false);
            }
        })();

        return () => {
            controller.abort();
        };
    }, [page, filters, refetchKey]);

    const onRetry = useCallback(() => {
        setRefetchKey((k) => k + 1);
    }, []);

    const onPageChange = useCallback((nextPage: number) => {
        setPage(nextPage);
    }, []);

    const updateFilter = useCallback(
        (key: string, value: string) => {
            // Compare against '' so undefined-key and empty-string are equal.
            // Prevents a spurious refetch when the caller "clears" an already-empty filter.
            if ((filters[key] ?? '') === value) return;
            setFilters((prev) => ({ ...prev, [key]: value }));
            setPage(1);
        },
        [filters]
    );

    const resetFilters = useCallback(() => {
        setFilters(initialFiltersRef.current);
        setPage(1);
    }, []);

    return {
        data,
        isLoading,
        error,
        onRetry,
        pagination: { page, totalPages, onPageChange },
        totalCount,
        filters,
        updateFilter,
        resetFilters,
    };
}
