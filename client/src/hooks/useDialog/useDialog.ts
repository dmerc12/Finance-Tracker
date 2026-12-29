import { useCallback, useState } from 'react';

export interface DialogState<T> {
    isOpen: boolean;
    item: T | null;
    open: (item?: T) => void;
    close: () => void;
}

/**
 * Modal state for a single dialog: an open flag plus an optional item
 * (the row being edited/deleted/reset).
 *
 * <p>The item is preserved across close() so the dialog's contents don't flicker
 * to empty during the close animation.
 * It's replaced on the next open(), or reset to null when open() is called with no argument.
 *
 * <p>Type parameter T:
 *  - Create-style dialogs with no row context use {@code useDialog<void>()}
 *  and call {@code open()} with no args.
 *  - Edit/delete/reset dialogs use {@code useDialog<Entity>()} and call {@code open(entity)}.
 *
 *  <p>Each dialog instance owns its own state - Create / Edit / Delete / Reset on the same page are
 *  four independent useDialog() calls, not one shared "which modal is open" flag.
 */
export default function useDialog<T = void>(): DialogState<T> {
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [item, setItem] = useState<T | null>(null);

    const open = useCallback((nextItem?: T) => {
        setItem(nextItem ?? null);
        setIsOpen(true);
    }, []);

    const close = useCallback(() => {
        setIsOpen(false);
    }, []);

    return { isOpen, item, open, close };
}
