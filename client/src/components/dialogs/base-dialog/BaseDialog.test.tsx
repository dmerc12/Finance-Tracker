import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { type ComponentProps } from 'react';
import BaseDialog from './BaseDialog.tsx';

type Props = Partial<ComponentProps<typeof BaseDialog>>;

const setup = (overrides: Props = {}) => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const merged = {
        open: true,
        title: 'Confirm action',
        onConfirm,
        onCancel,
        ...overrides,
    };
    const utils = render(
        <BaseDialog {...merged}>
            <p>Are you sure?</p>
        </BaseDialog>
    );
    return { onConfirm, onCancel, ...utils };
};

const getButton = (name: string, type: string = 'button') => screen.getByRole(type, { name });

const queryButton = (name: string, type: string = 'button') => screen.queryByRole(type, { name });

const DESTRUCTIVE_CLASS = /bg-destructive/;

describe('BaseDialog', () => {
    describe('rendering', () => {
        it('renders the title as a heading when open', () => {
            setup();
            expect(getButton('Confirm action', 'heading')).toBeInTheDocument();
        });

        it('renders children inside the dialog body', () => {
            setup();
            expect(screen.getByText('Are you sure?')).toBeInTheDocument();
        });

        it('does not render content when open is false', () => {
            setup({ open: false });
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
            expect(
                screen.queryByRole('heading', { name: 'Confirm action' })
            ).not.toBeInTheDocument();
        });

        it('uses custom confirmText and cancelText', () => {
            setup({ confirmText: 'Delete', cancelText: 'Keep' });
            expect(getButton('Delete')).toBeInTheDocument();
            expect(getButton('Keep')).toBeInTheDocument();
        });
    });

    describe('interactions', () => {
        it('calls onConfirm when confirm is clicked', async () => {
            const { onConfirm, onCancel } = setup();
            const user = userEvent.setup();
            await user.click(getButton('Save'));
            expect(onConfirm).toHaveBeenCalledTimes(1);
            expect(onCancel).not.toHaveBeenCalled();
        });

        it('calls onCancel when cancel is clicked', async () => {
            const { onConfirm, onCancel } = setup();
            const user = userEvent.setup();
            await user.click(getButton('Cancel'));
            expect(onCancel).toHaveBeenCalledTimes(1);
            expect(onConfirm).not.toHaveBeenCalled();
        });

        it('calls onCancel when Escape is pressed', async () => {
            const { onCancel } = setup();
            const user = userEvent.setup();
            await user.keyboard('{Escape}');
            expect(onCancel).toHaveBeenCalledTimes(1);
        });
    });

    describe('loading state', () => {
        it('disables both buttons while loading', () => {
            setup({ isLoading: true });
            expect(getButton('Cancel')).toBeDisabled();
            expect(getButton('Loading...')).toBeDisabled();
        });

        it('swaps the confirm label to "Loading..." while loading', () => {
            setup({ isLoading: true });
            expect(getButton('Loading...')).toBeInTheDocument();
            expect(queryButton('Save')).not.toBeInTheDocument();
        });

        it('blocks Escape-dismiss while loading', async () => {
            const { onCancel } = setup({ isLoading: true });
            const user = userEvent.setup();
            await user.keyboard('{Escape}');
            expect(onCancel).not.toHaveBeenCalled();
        });
    });

    describe('disableConfirm', () => {
        it('disables only the confirm button', () => {
            setup({ disableConfirm: true });
            expect(getButton('Save')).toBeDisabled();
            expect(getButton('Cancel')).not.toBeDisabled();
        });

        it('does not call onConfirm when confirm is disabled', async () => {
            const { onConfirm } = setup({ disableConfirm: true });
            const user = userEvent.setup();
            await user.click(getButton('Save'));
            expect(onConfirm).not.toHaveBeenCalled();
        });
    });

    describe('optional onConfirm', () => {
        it('hides the confirm button when no onConfirm is provided', () => {
            setup({ onConfirm: undefined });
            expect(queryButton('Save')).not.toBeInTheDocument();
            expect(getButton('Cancel')).toBeInTheDocument();
        });
    });

    describe('confirmVariant', () => {
        it('applies the destructive variant when requested', () => {
            setup({ confirmVariant: 'destructive' });
            expect(getButton('Save').className).toMatch(DESTRUCTIVE_CLASS);
        });

        it('uses the default variant otherwise', () => {
            setup();
            expect(getButton('Save').className).not.toMatch(DESTRUCTIVE_CLASS);
        });
    });
});
