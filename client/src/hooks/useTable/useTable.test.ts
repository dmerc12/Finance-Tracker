import useTable, { type TableFetcher, type TableFetchResult } from './useTable';
import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

interface Item {
    id: number;
}

const empty = (): TableFetchResult<Item> => ({ items: [], totalCount: 0, totalPages: 0 });
const some = (ids: number[], total = ids.length, pages = 1): TableFetchResult<Item> => ({
    items: ids.map((id) => ({ id })),
    totalCount: total,
    totalPages: pages,
});

const makeFetcher = (result: TableFetchResult<Item> = empty()) =>
    vi.fn<TableFetcher<Item>>().mockResolvedValue(result);

describe('useTable', () => {
    describe('initial fetch', () => {
        it('fetches page 1 with empty filters on mount', async () => {
            const fetcher = makeFetcher();
            renderHook(() => useTable<Item>({ fetcher }));
            await waitFor(() =>
                expect(fetcher).toHaveBeenCalledWith({
                    page: 1,
                    filters: {},
                    signal: expect.any(AbortSignal),
                })
            );
        });

        it('uses initialFilters on mount', async () => {
            const fetcher = makeFetcher();
            renderHook(() => useTable<Item>({ fetcher, initialFilters: { email: 'a@b.com' } }));
            await waitFor(() =>
                expect(fetcher).toHaveBeenCalledWith({
                    page: 1,
                    filters: { email: 'a@b.com' },
                    signal: expect.any(AbortSignal),
                })
            );
        });

        it('isLoading starts true, becomes false after fetch resolves', async () => {
            let resolve!: (v: TableFetchResult<Item>) => void;
            const fetcher = vi
                .fn<TableFetcher<Item>>()
                .mockReturnValueOnce(new Promise((r) => (resolve = r)));
            const { result } = renderHook(() => useTable<Item>({ fetcher }));
            expect(result.current.isLoading).toBe(true);
            await act(async () => {
                resolve(empty());
            });
            expect(result.current.isLoading).toBe(false);
        });

        it('populates data, totalCount, totalPages from the fetch response', async () => {
            const fetcher = makeFetcher(some([1, 2], 42, 5));
            const { result } = renderHook(() => useTable<Item>({ fetcher }));
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            expect(result.current.data).toEqual([{ id: 1 }, { id: 2 }]);
            expect(result.current.totalCount).toBe(42);
            expect(result.current.pagination.totalPages).toBe(5);
            expect(result.current.pagination.page).toBe(1);
        });
    });

    describe('page change', () => {
        it('fetches the new page with unchanged filters', async () => {
            const fetcher = makeFetcher();
            const { result } = renderHook(() =>
                useTable<Item>({ fetcher, initialFilters: { email: 'a@b.com' } })
            );
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            fetcher.mockClear();
            act(() => result.current.pagination.onPageChange(3));
            await waitFor(() =>
                expect(fetcher).toHaveBeenCalledWith({
                    page: 3,
                    filters: { email: 'a@b.com' },
                    signal: expect.any(AbortSignal),
                })
            );
            expect(result.current.pagination.page).toBe(3);
        });
    });

    describe('updateFilter', () => {
        it('updates filters and refetches from page 1', async () => {
            const fetcher = makeFetcher();
            const { result } = renderHook(() => useTable<Item>({ fetcher }));
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            fetcher.mockClear();
            act(() => result.current.updateFilter('email', 'a@b.com'));
            await waitFor(() =>
                expect(fetcher).toHaveBeenCalledWith({
                    page: 1,
                    filters: { email: 'a@b.com' },
                    signal: expect.any(AbortSignal),
                })
            );
            expect(result.current.filters).toEqual({ email: 'a@b.com' });
        });

        it('resets page to 1 when the filter changes while on a later page', async () => {
            const fetcher = makeFetcher(some([1], 100, 10));
            const { result } = renderHook(() => useTable<Item>({ fetcher }));
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            act(() => result.current.pagination.onPageChange(5));
            await waitFor(() => expect(result.current.pagination.page).toBe(5));
            act(() => result.current.updateFilter('email', 'a@b.com'));
            await waitFor(() => expect(result.current.pagination.page).toBe(1));
        });

        it('is a no-op when the new value equals the current value', async () => {
            const fetcher = makeFetcher();
            const { result } = renderHook(() =>
                useTable<Item>({ fetcher, initialFilters: { email: 'a@b.com' } })
            );
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            fetcher.mockClear();
            act(() => result.current.updateFilter('email', 'a@b.com'));
            expect(fetcher).not.toHaveBeenCalled();
        });

        it('treats undefined and empty string as equal for the no-op check', async () => {
            const fetcher = makeFetcher();
            const { result } = renderHook(() => useTable<Item>({ fetcher }));
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            fetcher.mockClear();
            act(() => result.current.updateFilter('email', ''));
            expect(fetcher).not.toHaveBeenCalled();
        });
    });

    describe('resetFilters', () => {
        it('restores initialFilters and refetches from page 1', async () => {
            const fetcher = makeFetcher();
            const { result } = renderHook(() =>
                useTable<Item>({
                    fetcher,
                    initialFilters: { email: 'initial@x.com' },
                })
            );
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            act(() => result.current.updateFilter('email', 'changed@x.com'));
            await waitFor(() => expect(result.current.filters).toEqual({ email: 'changed@x.com' }));
            fetcher.mockClear();
            act(() => result.current.resetFilters());
            await waitFor(() =>
                expect(fetcher).toHaveBeenCalledWith({
                    page: 1,
                    filters: { email: 'initial@x.com' },
                    signal: expect.any(AbortSignal),
                })
            );
            expect(result.current.filters).toEqual({ email: 'initial@x.com' });
        });

        it('resets page to 1', async () => {
            const fetcher = makeFetcher(some([1], 75, 10));
            const { result } = renderHook(() => useTable<Item>({ fetcher }));
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            act(() => result.current.pagination.onPageChange(5));
            await waitFor(() => expect(result.current.pagination.page).toBe(5));
            act(() => result.current.resetFilters());
            await waitFor(() => expect(result.current.pagination.page).toBe(1));
        });

        it('is a no-op when already at initial filters and page 1', async () => {
            const fetcher = makeFetcher();
            const { result } = renderHook(() =>
                useTable<Item>({ fetcher, initialFilters: { email: 'initial@x.com' } })
            );
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            fetcher.mockClear();
            act(() => result.current.resetFilters());
            expect(fetcher).not.toHaveBeenCalled();
        });
    });

    describe('error handling', () => {
        it('sets error message from a rejected fetch', async () => {
            const fetcher = vi
                .fn<TableFetcher<Item>>()
                .mockRejectedValue(new Error('Network down'));
            const { result } = renderHook(() => useTable<Item>({ fetcher }));
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            expect(result.current.error).toBe('Network down');
        });

        it('falls back to a generic message for non-Error rejections', async () => {
            const fetcher = vi.fn<TableFetcher<Item>>().mockRejectedValue('nope');
            const { result } = renderHook(() => useTable<Item>({ fetcher }));
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            expect(result.current.error).toBe('Failed to load');
        });

        it('clears error and refetches onRetry', async () => {
            const fetcher = vi
                .fn<TableFetcher<Item>>()
                .mockRejectedValueOnce(new Error('Boom'))
                .mockResolvedValueOnce(some([1]));
            const { result } = renderHook(() => useTable<Item>({ fetcher }));
            await waitFor(() => expect(result.current.error).toBe('Boom'));
            act(() => result.current.onRetry());
            await waitFor(() => {
                expect(result.current.error).toBeNull();
                expect(result.current.data).toEqual([{ id: 1 }]);
            });
        });
    });

    describe('fetcher identity', () => {
        it('does not refetch when the fetcher prop identity changes', async () => {
            const fetcher1 = makeFetcher();
            const fetcher2 = makeFetcher();
            const { rerender } = renderHook(
                ({ fetcher }: { fetcher: TableFetcher<Item> }) => useTable<Item>({ fetcher }),
                { initialProps: { fetcher: fetcher1 } }
            );
            await waitFor(() => expect(fetcher1).toHaveBeenCalledTimes(1));
            rerender({ fetcher: fetcher2 });
            await act(async () => {});
            expect(fetcher1).toHaveBeenCalledTimes(1);
            expect(fetcher2).not.toHaveBeenCalled();
        });

        it('uses the latest fetcher on the next page change', async () => {
            const fetcher1 = makeFetcher();
            const fetcher2 = makeFetcher(some([99]));
            const { rerender, result } = renderHook(
                ({ fetcher }: { fetcher: TableFetcher<Item> }) => useTable<Item>({ fetcher }),
                { initialProps: { fetcher: fetcher1 } }
            );
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            rerender({ fetcher: fetcher2 });
            act(() => result.current.pagination.onPageChange(2));
            await waitFor(() =>
                expect(fetcher2).toHaveBeenCalledWith({
                    page: 2,
                    filters: {},
                    signal: expect.any(AbortSignal),
                })
            );
        });
    });

    describe('stale response handling', () => {
        it('ignores a stale response that resolves after a newer request', async () => {
            let resolveFirst!: (v: TableFetchResult<Item>) => void;
            let resolveSecond!: (v: TableFetchResult<Item>) => void;
            const fetcher = vi
                .fn<TableFetcher<Item>>()
                .mockReturnValueOnce(new Promise((r) => (resolveFirst = r)))
                .mockReturnValueOnce(new Promise((r) => (resolveSecond = r)));
            const { result } = renderHook(() => useTable<Item>({ fetcher }));
            // Trigger a second fetch before the first resolves
            act(() => result.current.pagination.onPageChange(2));
            // Resolve the second (newer) fetch first - its data should win
            await act(async () => {
                resolveSecond(some([2]));
            });
            expect(result.current.data).toEqual([{ id: 2 }]);
            // Now resolve the stale first fetch - it must NOT overwrite
            await act(async () => {
                resolveFirst(some([1], 999, 999));
            });
            expect(result.current.data).toEqual([{ id: 2 }]);
            expect(result.current.totalCount).toBe(1);
            expect(result.current.pagination.totalPages).toBe(1);
        });
    });

    describe('AbortSignal', () => {
        it('aborts the previous request when a new fetch starts', async () => {
            const signals: AbortSignal[] = [];
            const fetcher = vi.fn<TableFetcher<Item>>((p) => {
                signals.push(p.signal);
                return new Promise(() => {}); // never resolves
            });
            const { result } = renderHook(() => useTable<Item>({ fetcher }));
            expect(signals).toHaveLength(1);
            expect(signals[0]!.aborted).toBe(false);
            act(() => result.current.pagination.onPageChange(2));
            expect(signals).toHaveLength(2);
            expect(signals[0]!.aborted).toBe(true);
            expect(signals[1]!.aborted).toBe(false);
        });

        it('aborts the pending request on unmount', async () => {
            const signals: AbortSignal[] = [];
            const fetcher = vi.fn<TableFetcher<Item>>((p) => {
                signals.push(p.signal);
                return new Promise(() => {});
            });
            const { unmount } = renderHook(() => useTable<Item>({ fetcher }));
            expect(signals[0]!.aborted).toBe(false);
            unmount();
            expect(signals[0]!.aborted).toBe(true);
        });
    });
});
