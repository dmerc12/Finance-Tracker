import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDebouncedInput } from './useDebouncedInput';

// The cache is module-level and persists across tests, so every test that
// cares about cache behavior uses its own unique instanceId.
let idCounter = 0;
const uniqueId = () => `test-instance-${idCounter++}`;

describe('useDebouncedInput', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('returns the initial value as localValue', () => {
        const onChange = vi.fn();
        const { result } = renderHook(() =>
            useDebouncedInput({ value: 'hello', onChange, instanceId: uniqueId() })
        );
        expect(result.current.localValue).toBe('hello');
    });

    it('updates localValue immediately when setLocalValue is called', () => {
        const onChange = vi.fn();
        const { result } = renderHook(() =>
            useDebouncedInput({ value: '', onChange, instanceId: uniqueId() })
        );
        act(() => {
            result.current.setLocalValue('typed');
        });
        expect(result.current.localValue).toBe('typed');
        expect(onChange).not.toHaveBeenCalledWith('typed');
    });

    it('calls onChange with the local value after the default 500ms delay', () => {
        const onChange = vi.fn();
        const { result } = renderHook(() =>
            useDebouncedInput({ value: '', onChange, instanceId: uniqueId() })
        );
        act(() => {
            result.current.setLocalValue('abc');
        });
        act(() => {
            vi.advanceTimersByTime(499);
        });
        expect(onChange).not.toHaveBeenCalled();
        act(() => {
            vi.advanceTimersByTime(1);
        });
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith('abc');
    });

    it('respects a custom debounceDelay', () => {
        const onChange = vi.fn();
        const { result } = renderHook(() =>
            useDebouncedInput({ value: '', onChange, debounceDelay: 200, instanceId: uniqueId() })
        );
        act(() => {
            result.current.setLocalValue('fast');
        });
        act(() => {
            vi.advanceTimersByTime(199);
        });
        expect(onChange).not.toHaveBeenCalled();
        act(() => {
            vi.advanceTimersByTime(1);
        });
        expect(onChange).toHaveBeenCalledWith('fast');
    });

    it('only fires once, with the latest value, when changes happen rapidly', () => {
        const onChange = vi.fn();
        const { result } = renderHook(() =>
            useDebouncedInput({ value: '', onChange, instanceId: uniqueId() })
        );
        act(() => {
            result.current.setLocalValue('a');
        });
        act(() => {
            vi.advanceTimersByTime(300);
        });
        act(() => {
            result.current.setLocalValue('ab');
        });
        act(() => {
            vi.advanceTimersByTime(300);
        });
        act(() => {
            result.current.setLocalValue('abc');
        });
        act(() => {
            vi.advanceTimersByTime(500);
        });
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith('abc');
    });

    it('does not call onChange on mount when the local value matches the prop', () => {
        const onChange = vi.fn();
        renderHook(() => useDebouncedInput({ value: 'initial', onChange, instanceId: uniqueId() }));
        act(() => {
            vi.advanceTimersByTime(1000);
        });
        expect(onChange).not.toHaveBeenCalled();
    });

    it('does not call onChange after unmount (timer is cleaned up)', () => {
        const onChange = vi.fn();
        const { result, unmount } = renderHook(() =>
            useDebouncedInput({ value: '', onChange, instanceId: uniqueId() })
        );
        act(() => {
            result.current.setLocalValue('pending');
        });
        unmount();
        act(() => {
            vi.advanceTimersByTime(1000);
        });
        expect(onChange).not.toHaveBeenCalled();
    });

    it('restarts the timer when onChange identity changes', () => {
        const first = vi.fn();
        const second = vi.fn();
        const { result, rerender } = renderHook(
            ({ onChange }) =>
                useDebouncedInput({
                    value: 'x',
                    onChange,
                    debounceDelay: 200,
                    instanceId: uniqueId(),
                }),
            { initialProps: { onChange: first } }
        );
        act(() => {
            result.current.setLocalValue('y');
        });
        act(() => {
            vi.advanceTimersByTime(100);
        });
        rerender({ onChange: second });
        act(() => {
            vi.advanceTimersByTime(199);
        });
        expect(first).not.toHaveBeenCalled();
        expect(second).not.toHaveBeenCalled();
        act(() => {
            vi.advanceTimersByTime(1);
        });
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledWith('y');
    });

    describe('syncing with the value prop', () => {
        it('updates localValue when the value prop changes', () => {
            const onChange = vi.fn();
            const id = uniqueId();
            const { result, rerender } = renderHook(
                ({ value }) => useDebouncedInput({ value, onChange, instanceId: id }),
                { initialProps: { value: 'start' } }
            );
            rerender({ value: 'from-parent' });
            expect(result.current.localValue).toBe('from-parent');
        });

        it('discards a pending edit and does not call onChange after an external reset', () => {
            const onChange = vi.fn();
            const id = uniqueId();
            const { result, rerender } = renderHook(
                ({ value }) => useDebouncedInput({ value, onChange, instanceId: id }),
                { initialProps: { value: '' } }
            );
            act(() => {
                result.current.setLocalValue('typed');
            });
            act(() => {
                vi.advanceTimersByTime(500);
            });
            expect(onChange).toHaveBeenCalledTimes(1);
            rerender({ value: 'typed' });
            act(() => {
                vi.advanceTimersByTime(1000);
            });
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(result.current.localValue).toBe('typed');
        });
    });

    describe('cache behavior', () => {
        it('restores the cached value when remounted with the same instanceId', () => {
            const id = uniqueId();
            const onChange = vi.fn();
            const first = renderHook(() =>
                useDebouncedInput({ value: 'server', onChange, instanceId: id })
            );
            act(() => {
                first.result.current.setLocalValue('draft');
            });
            act(() => {
                vi.advanceTimersByTime(500);
            });
            first.unmount();
            const second = renderHook(() =>
                useDebouncedInput({ value: 'server', onChange, instanceId: id })
            );
            expect(second.result.current.localValue).toBe('draft');
        });

        it('reports a restored draft to the parent when it differs from the prop', () => {
            const id = uniqueId();
            const firstOnChange = vi.fn();
            const secondOnChange = vi.fn();
            const first = renderHook(() =>
                useDebouncedInput({ value: 'server', onChange: firstOnChange, instanceId: id })
            );
            act(() => {
                first.result.current.setLocalValue('draft');
            });
            act(() => {
                vi.advanceTimersByTime(500);
            });
            first.unmount();
            renderHook(() =>
                useDebouncedInput({ value: 'server', onChange: secondOnChange, instanceId: id })
            );
            act(() => {
                vi.advanceTimersByTime(500);
            });
            expect(secondOnChange).toHaveBeenCalledTimes(1);
            expect(secondOnChange).toHaveBeenCalledWith('draft');
        });

        it('does not restore a value that was never flushed to the cache', () => {
            const id = uniqueId();
            const onChange = vi.fn();
            const first = renderHook(() =>
                useDebouncedInput({ value: 'server', onChange, instanceId: id })
            );
            act(() => {
                first.result.current.setLocalValue('unflushed');
            });
            first.unmount();
            const second = renderHook(() =>
                useDebouncedInput({ value: 'server', onChange, instanceId: id })
            );
            expect(second.result.current.localValue).toBe('server');
        });

        it('does not share cache between different instanceIds', () => {
            const onChange = vi.fn();
            const idA = uniqueId();
            const idB = uniqueId();
            const a = renderHook(() =>
                useDebouncedInput({ value: 'start', onChange, instanceId: idA })
            );
            act(() => {
                a.result.current.setLocalValue('only-in-A');
            });
            act(() => {
                vi.advanceTimersByTime(500);
            });
            a.unmount();
            const b = renderHook(() =>
                useDebouncedInput({ value: 'start', onChange, instanceId: idB })
            );
            expect(b.result.current.localValue).toBe('start');
        });

        it('never hits the cache when no instanceId is provided', () => {
            const onChange = vi.fn();
            const first = renderHook(() => useDebouncedInput({ value: 'server', onChange }));
            act(() => {
                first.result.current.setLocalValue('draft');
            });
            act(() => {
                vi.advanceTimersByTime(500);
            });
            first.unmount();
            const second = renderHook(() => useDebouncedInput({ value: 'server', onChange }));
            expect(second.result.current.localValue).toBe('server');
        });
    });
});
