import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { useState, type ComponentProps } from 'react';
import userEvent from '@testing-library/user-event';
import SelectFilter from './SelectFilter';

beforeAll(() => {
    // Radix Select relies on PointerEvent methods and ResizeObserver that jsdom lacks.
    Element.prototype.hasPointerCapture = vi.fn(() => false);
    Element.prototype.setPointerCapture = vi.fn();
    Element.prototype.releasePointerCapture = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
    // noinspection JSUnusedGlobalSymbols
    globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
    };
});

const defaultOptions = [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
    { value: 'pending', label: 'Pending' },
];

type Props = Partial<ComponentProps<typeof SelectFilter>>;

const setup = (overrides: Props = {}) => {
    const onChange = vi.fn();
    const utils = render(
        <SelectFilter
            value=""
            onChange={onChange}
            label="Status"
            options={defaultOptions}
            {...overrides}
        />
    );
    return { onChange, ...utils };
};

const openSelect = async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('combobox'));
    await screen.findByRole('listbox');
    return user;
};

describe('SelectFilter', () => {
    describe('rendering', () => {
        it('associates the label with the trigger', () => {
            setup();
            const trigger = screen.getByLabelText('Status');
            expect(trigger).toHaveAttribute('role', 'combobox');
        });

        it('shows the "All" option as the initial selection when value is empty', () => {
            setup();
            expect(screen.getByRole('combobox')).toHaveTextContent('All');
        });

        it('shows a custom allOptionLabel when provided', () => {
            setup({ allOptionLabel: 'Any status' });
            expect(screen.getByRole('combobox')).toHaveTextContent('Any status');
        });

        it('shows the selected option label when value is set', () => {
            setup({ value: 'active' });
            expect(screen.getByRole('combobox')).toHaveTextContent('Active');
        });

        it('disables the trigger when disabled is true', () => {
            setup({ disabled: true });
            expect(screen.getByRole('combobox')).toBeDisabled();
        });

        it('renders every option when opened', async () => {
            setup();
            await openSelect();
            expect(screen.getByRole('option', { name: 'Active' })).toBeInTheDocument();
            expect(screen.getByRole('option', { name: 'Inactive' })).toBeInTheDocument();
            expect(screen.getByRole('option', { name: 'Pending' })).toBeInTheDocument();
        });

        it('omits the "All" option when showAllOption is false', async () => {
            setup({ showAllOption: false, value: 'active' });
            await openSelect();
            expect(screen.queryByRole('option', { name: 'All' })).not.toBeInTheDocument();
        });

        it('renders only the "All" option when options is empty and showAllOption is true', async () => {
            setup({ options: [] });
            await openSelect();
            expect(screen.getAllByRole('option')).toHaveLength(1);
            expect(screen.getByRole('option', { name: 'All' })).toBeInTheDocument();
        });
    });

    describe('selection', () => {
        it('calls onChange with the option value when an option is clicked', async () => {
            const { onChange } = setup();
            const user = await openSelect();
            await user.click(screen.getByRole('option', { name: 'Active' }));
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onChange).toHaveBeenCalledWith('active');
        });

        it('calls onChange with an empty string when the "All" option is clicked', async () => {
            const { onChange } = setup({ value: 'active' });
            const user = await openSelect();
            await user.click(screen.getByRole('option', { name: 'All' }));
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onChange).toHaveBeenCalledWith('');
        });

        it('closes the popover after selection', async () => {
            setup();
            const user = await openSelect();
            await user.click(screen.getByRole('option', { name: 'Active' }));
            await waitFor(() => {
                expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
            });
        });
    });

    describe('controlled round-trip', () => {
        function Harness() {
            const [value, setValue] = useState('');
            return (
                <SelectFilter
                    value={value}
                    onChange={setValue}
                    label="Status"
                    options={defaultOptions}
                />
            );
        }

        it('updates the trigger when the selection changes', async () => {
            render(<Harness />);
            expect(screen.getByRole('combobox')).toHaveTextContent('All');
            const user = await openSelect();
            await user.click(screen.getByRole('option', { name: 'Inactive' }));
            await waitFor(() => {
                expect(screen.getByRole('combobox')).toHaveTextContent('Inactive');
            });
        });
    });
});
