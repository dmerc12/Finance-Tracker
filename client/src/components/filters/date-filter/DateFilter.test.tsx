import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { useState, type ComponentProps } from 'react';
import userEvent from '@testing-library/user-event';
import DateFilter from './DateFilter';

beforeAll(() => {
    // Radix Popover needs these if the content ever measures; harmless in jsdom.
    Element.prototype.hasPointerCapture = vi.fn(() => false);
    Element.prototype.setPointerCapture = vi.fn();
    Element.prototype.releasePointerCapture = vi.fn();
    // noinspection JSUnusedGlobalSymbols
    globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
    };
});

type Props = Partial<ComponentProps<typeof DateFilter>>;

const setup = (overrides: Props = {}) => {
    const onChange = vi.fn();
    const utils = render(<DateFilter value="" onChange={onChange} {...overrides} />);
    return { onChange, ...utils };
};

const getTrigger = (label = 'Date') => screen.getByLabelText(label);
const getClear = () => screen.getByRole('button', { name: /^clear/i });

const openPopover = async () => {
    const user = userEvent.setup();
    await user.click(getTrigger());
    await screen.findByRole('dialog');
    return user;
};

const dayButtons = () =>
    screen
        .getAllByRole('button')
        .filter((b) => /^\d+$/.test(b.textContent?.trim() ?? '') && b.closest('[role="gridcell"]'));

describe('DateFilter', () => {
    describe('rendering', () => {
        it('associates the label with the trigger', () => {
            setup();
            const trigger = getTrigger();
            expect(trigger.tagName).toBe('BUTTON');
        });

        it('shows the placeholder when value is empty', () => {
            setup();
            expect(getTrigger()).toHaveTextContent('Select a date');
        });

        it('shows a formatted date when value is set', () => {
            setup({ value: '2025-01-15' });
            expect(getTrigger()).toHaveTextContent('Jan 15, 2025');
        });

        it('uses a custom label and placeholder', () => {
            setup({ label: 'Created after', placeholder: 'Pick start date' });
            const trigger = getTrigger('Created after');
            expect(trigger).toBeInTheDocument();
            expect(trigger).toHaveTextContent('Pick start date');
        });

        it('disables the trigger when disabled is true', () => {
            setup({ disabled: true });
            expect(getTrigger()).toBeDisabled();
        });

        it('hides the clear button when value is empty', () => {
            setup();
            expect(screen.queryByRole('button', { name: /clear/i })).not.toBeInTheDocument();
        });

        it('shows the clear button when value is set', () => {
            setup({ value: '2025-01-15' });
            expect(getClear()).toBeInTheDocument();
        });

        it('falls back to the placeholder if value is malformed', () => {
            setup({ value: 'not-a-date' });
            expect(getTrigger()).toHaveTextContent('Select a date');
        });
    });

    describe('selection', () => {
        it('opens the calendar when the trigger is clicked', async () => {
            setup();
            await openPopover();
            expect(screen.getByRole('dialog')).toBeInTheDocument();
            expect(screen.getByRole('grid')).toBeInTheDocument();
        });

        it('calls onChange with a yyyy-MM-dd string when a day is clicked', async () => {
            const { onChange } = setup();
            const user = await openPopover();
            const days = dayButtons();
            expect(days.length).toBeGreaterThan(0);
            await user.click(days[0]!);
            expect(onChange).toHaveBeenCalledTimes(1);
            const emitted = onChange.mock.calls[0][0] as string;
            expect(emitted).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        });

        it('closes the popover after selecting a day', async () => {
            setup();
            const user = await openPopover();
            await user.click(dayButtons()[0]!);
            await waitFor(() => {
                expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
            });
        });
    });

    describe('clear', () => {
        it('calls onChange with an empty string when the clear button is clicked', async () => {
            const { onChange } = setup({ value: '2025-01-15' });
            const user = userEvent.setup();
            await user.click(getClear());
            expect(onChange).toHaveBeenCalledWith('');
        });

        it('does not open the popover when the clear button is clicked', async () => {
            const { onChange } = setup({ value: '2025-01-15' });
            const user = userEvent.setup();
            await user.click(getClear());
            expect(onChange).toHaveBeenCalledWith('');
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });

        it('activates clear via Enter', async () => {
            const { onChange } = setup({ value: '2025-01-15' });
            const user = userEvent.setup();
            getClear().focus();
            await user.keyboard('{Enter}');
            expect(onChange).toHaveBeenCalledWith('');
        });

        it('activates clear via Space', async () => {
            const { onChange } = setup({ value: '2025-01-15' });
            const user = userEvent.setup();
            getClear().focus();
            await user.keyboard(' ');
            expect(onChange).toHaveBeenCalledWith('');
        });
    });

    describe('controlled round-trip', () => {
        function Harness() {
            const [value, setValue] = useState('');
            return <DateFilter value={value} onChange={setValue} />;
        }

        it('updates the trigger display after selection and after clear', async () => {
            render(<Harness />);
            const user = userEvent.setup();
            // Open, pick a day, verify formatted display
            await user.click(getTrigger());
            await screen.findByRole('dialog');
            await user.click(dayButtons()[0]!);
            await waitFor(() => {
                const trigger = getTrigger();
                expect(trigger.textContent).not.toContain('Select a date');
                expect(trigger.textContent).toMatch(/\w{3}\s+\d{1,2},\s+\d{4}/);
            });
            // Clear and verify the placeholder returns.
            await user.click(getClear());
            expect(getTrigger()).toHaveTextContent('Select a date');
        });
    });
});
