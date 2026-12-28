import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../../ui';
import type { ReactNode } from 'react';

interface BaseDialogProps {
    open: boolean;
    onCancel: () => void;
    title: string;
    children: ReactNode;
    onConfirm?: () => void;
    confirmText?: string;
    cancelText?: string;
    confirmVariant?: 'default' | 'destructive';
    isLoading?: boolean;
    disableConfirm?: boolean;
}

/**
 * Form-modal wrapper
 *
 * <p>Owns the common skeleton: Dialog + DialogContent + DialogHeader/Title +
 * DialogFooter with Cancel/Confirm buttons.
 * The loading pattern is consistent across all forms -
 * isLoading disables both buttons and swaps Confirm's label to "Loading...",
 * and onCancel is blocked while loading so a stray escape or backdrop click can't dismiss mid-request.
 *
 * <p>Not for confirmations - those use AlertDialog directly,
 * which prevents outside-click/escape dismissal by design.
 * BaseDialog intentionally allows both;
 * a form the user is filling can be closed if they change their mind.
 */
export default function BaseDialog({
    open,
    onCancel,
    title,
    children,
    onConfirm,
    confirmText = 'Save',
    cancelText = 'Cancel',
    confirmVariant = 'default',
    isLoading = false,
    disableConfirm = false,
}: BaseDialogProps) {
    return (
        <Dialog
            open={open}
            onOpenChange={(o) => {
                // Guard: escape/backdrop/X while loading is a no-op
                if (!o && !isLoading) onCancel();
            }}
        >
            <DialogContent aria-describedby={undefined}>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                </DialogHeader>
                {children}
                <DialogFooter>
                    <Button variant="outline" onClick={onCancel} disabled={isLoading}>
                        {cancelText}
                    </Button>
                    {onConfirm && (
                        <Button
                            variant={confirmVariant}
                            onClick={onConfirm}
                            disabled={isLoading || disableConfirm}
                        >
                            {isLoading ? 'Loading...' : confirmText}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
