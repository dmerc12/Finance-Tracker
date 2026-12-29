import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import PreviousButton from './previous-button';

describe('PreviousButton', () => {
    it('renders a button with the chevron-left icon', () => {
        render(<PreviousButton aria-label="Previous" />);
        const button = screen.getByRole('button', { name: 'Previous' });
        expect(button).toBeInTheDocument();
        expect(button.querySelector('svg.lucide-chevron-left')).not.toBeNull();
    });

    it('applies the default layout and variant classes', () => {
        render(<PreviousButton aria-label="Previous" />);
        const button = screen.getByRole('button');
        expect(button).toHaveClass('absolute');
        expect(button).toHaveClass('left-1');
        expect(button).toHaveClass('size-7');
        expect(button).toHaveClass('bg-transparent');
    });

    it('merges a custom className with the defaults', () => {
        render(<PreviousButton className="my-custom" aria-label="Previous" />);
        const button = screen.getByRole('button');
        expect(button).toHaveClass('my-custom');
        expect(button).toHaveClass('left-1');
    });

    it('forwards onClick and other button props', async () => {
        const onClick = vi.fn();
        const user = userEvent.setup();
        render(<PreviousButton onClick={onClick} aria-label="Previous" />);
        await user.click(screen.getByRole('button'));
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('respects the disabled prop', () => {
        render(<PreviousButton disabled aria-label="Previous" />);
        expect(screen.getByRole('button')).toBeDisabled();
    });
});
