import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import NextButton from './next-button';

describe('NextButton', () => {
    it('renders a button with the chevron-right icon', () => {
        render(<NextButton aria-label="Next" />);
        const button = screen.getByRole('button', { name: 'Next' });
        expect(button).toBeInTheDocument();
        expect(button.querySelector('svg.lucide-chevron-right')).not.toBeNull();
    });

    it('applies the default layout and variant classes', () => {
        render(<NextButton aria-label="Next" />);
        const button = screen.getByRole('button');
        expect(button).toHaveClass('absolute');
        expect(button).toHaveClass('right-1');
        expect(button).toHaveClass('size-7');
        expect(button).toHaveClass('bg-transparent');
    });

    it('merges a custom className with the defaults', () => {
        render(<NextButton className="my-custom" aria-label="Next" />);
        const button = screen.getByRole('button');
        expect(button).toHaveClass('my-custom');
        expect(button).toHaveClass('right-1');
    });

    it('forwards onClick and other button props', async () => {
        const onClick = vi.fn();
        const user = userEvent.setup();
        render(<NextButton onClick={onClick} aria-label="Next" />);
        await user.click(screen.getByRole('button'));
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('respects the disabled prop', () => {
        render(<NextButton disabled aria-label="Next" />);
        expect(screen.getByRole('button')).toBeDisabled();
    });
});
