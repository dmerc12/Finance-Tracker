import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import TextFilter from './TextFilter';
import React from 'react';

// jsdom has no ResizeObserver, and Radix's tooltip positioning needs one.
// If more components get Radix tests, move this into vitest setup file.
// noinspection JSUnusedGlobalSymbols
vi.stubGlobal(
    'ResizeObserver',
    class {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
    }
);

// The draft cache inside useDebouncedInput is module-level, so every render
// gets its own instanceId to keep tests isolated
let idCounter = 0;
const uniqueId = () => `text-filter-test-${idCounter++}`;

type Props = Partial<React.ComponentProps<typeof TextFilter>>;

const setup = (props: Props = {}) => {
    const onChange = vi.fn();
    const instanceId = uniqueId();
    const utils = render(
        <TextFilter value="" onChange={onChange} instanceId={instanceId} {...props} />
    );
    return { onChange, instanceId, input: screen.getByRole('textbox'), ...utils };
};

const typeInto = (input: HTMLElement, text: string) => {
    fireEvent.change(input, { target: { value: text } });
};

afterEach(() => {
    cleanup();
});

describe('TextFilter', () => {
    describe('rendering', () => {
        it('associates the label with the input', () => {
            const { input } = setup();
            expect(screen.getByLabelText('Search')).toBe(input);
        });

        it('focuses the input when the label is clicked', async () => {
            const user = userEvent.setup();
            const { input } = setup();
            await user.click(screen.getByText('Search'));
            expect(input).toHaveFocus();
        });

        it('uses a custom label and placeholder', () => {
            const { input } = setup({ label: 'Last name', placeholder: 'Type a name' });
            expect(screen.getByLabelText('Last name')).toBe(input);
            expect(input).toHaveAttribute('placeholder', 'Type a name');
        });

        it('shows the value prop as the initial input value', () => {
            const { input } = setup({ value: 'hello' });
            expect(input).toHaveValue('hello');
        });

        it('disables the input when disabled is true', () => {
            const { input } = setup({ disabled: true });
            expect(input).toBeDisabled();
        });

        it('renders the help button by default, labelled after the field', () => {
            setup({ label: 'Last name' });
            expect(screen.getByRole('button', { name: 'Last name help' })).toBeInTheDocument();
        });

        it('omits the help button when showHelpText is false', () => {
            setup({ showHelpText: false });
            expect(screen.queryByRole('button')).not.toBeInTheDocument();
        });
    });

    describe('help tooltip', () => {
        it('shows the default help text on hover', async () => {
            const user = userEvent.setup();
            setup();
            await user.hover(screen.getByRole('button', { name: 'Search help' }));
            expect(await screen.findByRole('tooltip')).toHaveTextContent(
                'Partial matches accepted'
            );
        });

        it('shows custom help text', async () => {
            const user = userEvent.setup();
            setup({ helpText: 'Matches first or last name' });
            await user.hover(screen.getByRole('button', { name: 'Search help' }));
            expect(await screen.findByRole('tooltip')).toHaveTextContent(
                'Matches first or last name'
            );
        });

        it('shows the tooltip when the help button receives keyboard focus', async () => {
            const user = userEvent.setup();
            setup();
            await user.tab(); // The help button comes before the input in DOM order
            expect(screen.getByRole('button', { name: 'Search help' })).toHaveFocus();
            expect(await screen.findByRole('tooltip')).toHaveTextContent(
                'Partial matches accepted'
            );
        });

        it('does not submit an enclosing form when the help button is clicked', async () => {
            const user = userEvent.setup();
            const onSubmit = vi.fn((e: React.SubmitEvent) => e.preventDefault());
            render(
                <form onSubmit={onSubmit}>
                    <TextFilter value="" onChange={vi.fn()} instanceId={uniqueId()} />
                </form>
            );
            await user.click(screen.getByRole('button', { name: 'Search help' }));
            expect(onSubmit).not.toHaveBeenCalled();
        });
    });

    describe('debouncing', () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });

        afterEach(() => {
            vi.useRealTimers();
        });

        it('updates the input immediately but calls onChange only after 500ms', () => {
            const { onChange, input } = setup();
            typeInto(input, 'abc');
            expect(input).toHaveValue('abc');
            expect(onChange).not.toHaveBeenCalled();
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
            const { onChange, input } = setup({ debounceDelay: 200 });
            typeInto(input, 'fast');
            act(() => {
                vi.advanceTimersByTime(199);
            });
            expect(onChange).not.toHaveBeenCalled();
            act(() => {
                vi.advanceTimersByTime(1);
            });
            expect(onChange).toHaveBeenCalledWith('fast');
        });

        it('collapses rapid typing into one call with the latest value', () => {
            const { onChange, input } = setup();
            typeInto(input, 'a');
            act(() => {
                vi.advanceTimersByTime(300);
            });
            typeInto(input, 'ab');
            act(() => {
                vi.advanceTimersByTime(300);
            });
            typeInto(input, 'abc');
            act(() => {
                vi.advanceTimersByTime(500);
            });
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onChange).toHaveBeenCalledWith('abc');
        });

        it('does not call onChange on mount', () => {
            const { onChange } = setup({ value: 'initial' });
            act(() => {
                vi.advanceTimersByTime(1000);
            });
            expect(onChange).not.toHaveBeenCalled();
        });

        it('follows the value prop when the parent clears it', () => {
            const onChange = vi.fn();
            const instanceId = uniqueId();
            const { rerender } = render(
                <TextFilter value="" onChange={onChange} instanceId={instanceId} />
            );
            const input = screen.getByRole('textbox');
            typeInto(input, 'abc');
            act(() => {
                vi.advanceTimersByTime(500);
            });
            expect(onChange).toHaveBeenCalledTimes(1);
            // Parent stores the value, then a "clear filters" button resets it.
            rerender(<TextFilter value="abc" onChange={onChange} instanceId={instanceId} />);
            rerender(<TextFilter value="" onChange={onChange} instanceId={instanceId} />);
            expect(screen.getByRole('textbox')).toHaveValue('');
            act(() => {
                vi.advanceTimersByTime(1000);
            });
            expect(onChange).toHaveBeenCalledTimes(1);
        });

        it('restores a flushed draft when remounted with the same instanceId', () => {
            const instanceId = uniqueId();
            const first = render(
                <TextFilter value="" onChange={vi.fn()} instanceId={instanceId} />
            );
            typeInto(screen.getByRole('textbox'), 'draft');
            act(() => {
                vi.advanceTimersByTime(500);
            });
            first.unmount();
            render(<TextFilter value="" onChange={vi.fn()} instanceId={instanceId} />);
            expect(screen.getByRole('textbox')).toHaveValue('draft');
        });
    });
});
