import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import Toggle from './toggle';

describe('Toggle', () => {
    describe('rendering', () => {
        it('renders a button with data-slot="toggle" and aria-pressed="false"', () => {
            render(<Toggle>Click</Toggle>);
            const button = screen.getByRole('button', { name: 'Click' });
            expect(button).toHaveAttribute('data-slot', 'toggle');
            expect(button).toHaveAttribute('aria-pressed', 'false');
        });

        it('applies default variant and size classes', () => {
            render(<Toggle>Click</Toggle>);
            const button = screen.getByRole('button');
            expect(button).toHaveClass('bg-transparent');
            expect(button).toHaveClass('h-9');
            expect(button).not.toHaveClass('border-input');
        });

        it('applies variant="outline" classes', () => {
            render(<Toggle variant="outline">Click</Toggle>);
            const button = screen.getByRole('button');
            expect(button).toHaveClass('border');
            expect(button).toHaveClass('border-input');
        });

        it.each([
            ['sm', 'h-8'],
            ['default', 'h-9'],
            ['lg', 'h-10'],
        ] as const)('applies size=%s (expected class: %s)', (size, expectedClass) => {
            render(<Toggle size={size}>Click</Toggle>);
            expect(screen.getByRole('button')).toHaveClass(expectedClass);
        });

        it('merges a custom className', () => {
            render(<Toggle className="my-custom">Click</Toggle>);
            expect(screen.getByRole('button')).toHaveClass('my-custom');
        });
    });

    describe('uncontrolled behavior', () => {
        it('toggles aria-pressed on click', async () => {
            const user = userEvent.setup();
            render(<Toggle>Click</Toggle>);
            const button = screen.getByRole('button');
            expect(button).toHaveAttribute('aria-pressed', 'false');
            await user.click(button);
            expect(button).toHaveAttribute('aria-pressed', 'true');
            await user.click(button);
            expect(button).toHaveAttribute('aria-pressed', 'false');
        });

        it('respects defaultPressed', () => {
            render(<Toggle defaultPressed>Click</Toggle>);
            expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
        });

        it('calls onPressedChange with the new state', async () => {
            const onPressedChange = vi.fn();
            const user = userEvent.setup();
            render(<Toggle onPressedChange={onPressedChange}>Click</Toggle>);
            const button = screen.getByRole('button');
            await user.click(button);
            expect(onPressedChange).toHaveBeenCalledWith(true);
            await user.click(button);
            expect(onPressedChange).toHaveBeenCalledWith(false);
        });
    });

    describe('controlled behavior', () => {
        it('does not change aria-pressed on its own when pressed is provided', async () => {
            const user = userEvent.setup();
            render(<Toggle pressed>Click</Toggle>);
            const button = screen.getByRole('button');
            await user.click(button);
            // parent did not update - controlled value wins
            expect(button).toHaveAttribute('aria-pressed', 'true');
        });

        it('still calls onPressedChange with the intended new value', async () => {
            const onPressedChange = vi.fn();
            const user = userEvent.setup();
            render(
                <Toggle pressed onPressedChange={onPressedChange}>
                    Click
                </Toggle>
            );
            await user.click(screen.getByRole('button'));
            expect(onPressedChange).toHaveBeenCalledWith(false);
        });
    });

    describe('disabled', () => {
        it('marks the button disabled and prevents toggling', async () => {
            const user = userEvent.setup();
            render(<Toggle disabled>Click</Toggle>);
            const button = screen.getByRole('button');
            expect(button).toBeDisabled();
            await user.click(button);
            expect(button).toHaveAttribute('aria-pressed', 'false');
        });

        it('does not fire onPressedChange when disabled', async () => {
            const onPressedChange = vi.fn();
            const user = userEvent.setup();
            render(
                <Toggle disabled onPressedChange={onPressedChange}>
                    Click
                </Toggle>
            );
            await user.click(screen.getByRole('button'));
            expect(onPressedChange).not.toHaveBeenCalled();
        });
    });
});
