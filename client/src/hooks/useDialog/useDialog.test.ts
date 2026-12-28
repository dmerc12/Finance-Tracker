import { renderHook, act } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import useDialog from './useDialog';

interface User {
    id: number;
    name: string;
}

const alice: User = { id: 1, name: 'Alice' };
const bob: User = { id: 2, name: 'Bob' };

describe('useDialog', () => {
    describe('initial state', () => {
        it('starts closed with no item', () => {
            const { result } = renderHook(() => useDialog<User>());
            expect(result.current.isOpen).toBe(false);
            expect(result.current.item).toBeNull();
        });
    });

    describe('open', () => {
        it('opens with the provided item', () => {
            const { result } = renderHook(() => useDialog<User>());
            act(() => {
                result.current.open(alice);
            });
            expect(result.current.isOpen).toBe(true);
            expect(result.current.item).toBe(alice);
        });

        it('opens with no item when called without args (create-style)', () => {
            const { result } = renderHook(() => useDialog<void>());
            act(() => {
                result.current.open();
            });
            expect(result.current.isOpen).toBe(true);
            expect(result.current.item).toBeNull();
        });
    });

    describe('close', () => {
        it('closes the dialog', () => {
            const { result } = renderHook(() => useDialog<User>());
            act(() => {
                result.current.open(alice);
            });
            act(() => {
                result.current.close();
            });
            expect(result.current.isOpen).toBe(false);
        });

        it('preserves the item on close (no flicker during close animation)', () => {
            const { result } = renderHook(() => useDialog<User>());
            act(() => {
                result.current.open(alice);
            });
            act(() => {
                result.current.close();
            });
            expect(result.current.item).toBe(alice);
        });
    });

    describe('reopening', () => {
        it('replaces the item when reopened with a different item', () => {
            const { result } = renderHook(() => useDialog<User>());
            act(() => {
                result.current.open(alice);
            });
            act(() => {
                result.current.close();
            });
            act(() => {
                result.current.open(bob);
            });
            expect(result.current.item).toBe(bob);
            expect(result.current.isOpen).toBe(true);
        });

        it('resets the item to null when reopened without an arg', () => {
            const { result } = renderHook(() => useDialog<User>());
            act(() => {
                result.current.open(alice);
            });
            act(() => {
                result.current.close();
            });
            act(() => {
                result.current.open();
            });
            expect(result.current.item).toBeNull();
            expect(result.current.isOpen).toBe(true);
        });
    });

    describe('multiple cycles', () => {
        it('stays consistent across open/close cycles', () => {
            const { result } = renderHook(() => useDialog<User>());
            act(() => {
                result.current.open(alice);
            });
            expect(result.current.isOpen).toBe(true);
            expect(result.current.item).toBe(alice);
            act(() => {
                result.current.close();
            });
            expect(result.current.isOpen).toBe(false);
            expect(result.current.item).toBe(alice);
            act(() => {
                result.current.open(bob);
            });
            expect(result.current.isOpen).toBe(true);
            expect(result.current.item).toBe(bob);
            act(() => {
                result.current.close();
            });
            expect(result.current.isOpen).toBe(false);
            expect(result.current.item).toBe(bob);
        });
    });
});
