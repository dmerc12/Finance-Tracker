import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { type ComponentProps } from 'react';
import NumberFilter from './NumberFilter';

// The draft cache inside useDebouncedInput is module-level,
// so every render gets its own instanceId to keep tests isolated.
let idCounter = 0;
const uniqueId = () => `number-filter-test-${idCounter++}`;

type Props = Partial<ComponentProps<typeof NumberFilter>>;

const setup = (props: Props = {}) => {
    const onChange = vi.fn();
    const instanceId = uniqueId();
    const utils = render(
        <NumberFilter value="" onChange={onChange} instanceId={instanceId} {...props} />
    );
    return { onChange, instanceId, input: screen.getByRole('spinbutton'), ...utils };
};

const typeInto = (input: HTMLElement, text: string) => {
    fireEvent.change(input, { target: { value: text } });
};

afterEach(() => {
    cleanup();
});

describe('NumberFilter', () => {
    describe('rendering', () => {
        it('associates the label with the input', () => {
            const { input } = setup();
            expect(screen.getByLabelText('Value')).toBe(input);
        });

        it('focuses the input when the label is clicked', async () => {
            const user = userEvent.setup();
            const { input } = setup();
            await user.click(screen.getByText('Value'));
            expect(input).toHaveFocus();
        });

        it('renders an input with type="number" (role spinbutton)', () => {
            const { input } = setup();
            expect(input).toHaveAttribute('type', 'number');
        });

        it('uses a custom label and placeholder', () => {
            const { input } = setup({ label: 'Minimum amount', placeholder: '100' });
            expect(screen.getByLabelText('Minimum amount')).toBe(input);
            expect(input).toHaveAttribute('placeholder', '100');
        });

        it('shows the value prop as the initial input value', () => {
            const { input } = setup({ value: '42.5' });
            expect(input).toHaveValue(42.5);
        });

        it('disables the input when disabled is true', () => {
            const { input } = setup({ disabled: true });
            expect(input).toBeDisabled();
        });

        it('forwards min, max, and step attributes', () => {
            const { input } = setup({ min: 0, max: 1000, step: 0.01 });
            expect(input).toHaveAttribute('min', '0');
            expect(input).toHaveAttribute('max', '1000');
            expect(input).toHaveAttribute('step', '0.01');
        });

        it('defaults step to 1 when not provided', () => {
            const { input } = setup();
            expect(input).toHaveAttribute('step', '1');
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
            typeInto(input, '42');
            expect(onChange).not.toHaveBeenCalled();
            act(() => {
                vi.advanceTimersByTime(499);
            });
            expect(onChange).not.toHaveBeenCalled();
            act(() => {
                vi.advanceTimersByTime(1);
            });
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onChange).toHaveBeenCalledWith('42');
        });

        it('respects a custom debounceDelay', () => {
            const { onChange, input } = setup({ debounceDelay: 200 });
            typeInto(input, '100');
            act(() => {
                vi.advanceTimersByTime(199);
            });
            expect(onChange).not.toHaveBeenCalled();
            act(() => {
                vi.advanceTimersByTime(1);
            });
            expect(onChange).toHaveBeenCalledWith('100');
        });

        it('collapses rapid typing into one call with the latest value', () => {
            const { onChange, input } = setup();
            typeInto(input, '1');
            act(() => {
                vi.advanceTimersByTime(300);
            });
            typeInto(input, '12');
            act(() => {
                vi.advanceTimersByTime(300);
            });
            typeInto(input, '123');
            act(() => {
                vi.advanceTimersByTime(500);
            });
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onChange).toHaveBeenCalledWith('123');
        });

        it('does not call onChange on mount', () => {
            const { onChange } = setup({ value: '99' });
            act(() => {
                vi.advanceTimersByTime(1000);
            });
            expect(onChange).not.toHaveBeenCalled();
        });

        it('follows the value prop when the parent clears it', () => {
            const onChange = vi.fn();
            const instanceId = uniqueId();
            const { rerender } = render(
                <NumberFilter value="" onChange={onChange} instanceId={instanceId} />
            );
            const input = screen.getByRole('spinbutton');
            typeInto(input, '50');
            act(() => {
                vi.advanceTimersByTime(500);
            });
            expect(onChange).toHaveBeenCalledTimes(1);
            rerender(<NumberFilter value="50" onChange={onChange} instanceId={instanceId} />);
            rerender(<NumberFilter value="" onChange={onChange} instanceId={instanceId} />);
            expect(screen.getByRole('spinbutton')).toHaveValue(null);
            act(() => {
                vi.advanceTimersByTime(1000);
            });
            expect(onChange).toHaveBeenCalledTimes(1);
        });

        it('restores a flushed draft when remounted with the same instanceId', () => {
            const instanceId = uniqueId();
            const first = render(
                <NumberFilter value="" onChange={vi.fn()} instanceId={instanceId} />
            );
            typeInto(screen.getByRole('spinbutton'), '77');
            act(() => {
                vi.advanceTimersByTime(500);
            });
            first.unmount();
            render(<NumberFilter value="" onChange={vi.fn()} instanceId={instanceId} />);
            expect(screen.getByRole('spinbutton')).toHaveValue(77);
        });

        it('accepts an empty string as a valid "no filter" state', () => {
            const { onChange, input } = setup({ value: '100' });
            typeInto(input, '');
            act(() => {
                vi.advanceTimersByTime(500);
            });
            expect(onChange).toHaveBeenCalledWith('');
        });
    });
});
