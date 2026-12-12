import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeAll, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import SelectSeparator from './select-separator';
import SelectTrigger from './select-trigger';
import SelectContent from './select-content';
import SelectGroup from './select-group';
import SelectLabel from './select-label';
import SelectValue from './select-value';
import SelectItem from './select-item';
import Select from './select';

// Radix Select relies on PointerEvent methods and ResizeObserver that jsdom doesn't provide.
// Without these stubs, opening the popover throws before any of our wrapper code runs.
beforeAll(() => {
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

interface RenderArgs {
    defaultValue?: string;
    size?: 'sm' | 'default';
    position?: 'popper' | 'item-aligned';
    triggerClassName?: string;
    contentClassName?: string;
}

const renderSelect = ({
    defaultValue,
    size,
    position,
    triggerClassName,
    contentClassName,
}: RenderArgs = {}) =>
    render(
        <Select defaultValue={defaultValue}>
            <SelectTrigger size={size} className={triggerClassName} aria-label="Fruit">
                <SelectValue placeholder="Pick a fruit" />
            </SelectTrigger>
            <SelectContent position={position} className={contentClassName}>
                <SelectGroup>
                    <SelectLabel>Fruits</SelectLabel>
                    <SelectItem value="apple">Apple</SelectItem>
                    <SelectItem value="banana">Banana</SelectItem>
                    <SelectSeparator />
                    <SelectItem value="cherry">Cherry</SelectItem>
                </SelectGroup>
            </SelectContent>
        </Select>
    );

// Opens the popover and returns the userEvent instance so tests can interact further.
// pointerEventsCheck: 0 is needed because Radix gates pointer capture on the trigger.
const openSelect = async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('combobox'));
    await screen.findByRole('listbox');
    return user;
};

describe('Select primitives', () => {
    describe('SelectTrigger', () => {
        it('renders with data-slot and the default size', () => {
            renderSelect();
            const trigger = screen.getByRole('combobox');
            expect(trigger).toHaveAttribute('data-slot', 'select-trigger');
            expect(trigger).toHaveAttribute('data-size', 'default');
        });

        it('renders with size="sm"', () => {
            renderSelect({ size: 'sm' });
            expect(screen.getByRole('combobox')).toHaveAttribute('data-size', 'sm');
        });

        it('merges a custom className', () => {
            renderSelect({ triggerClassName: 'custom-trigger' });
            expect(screen.getByRole('combobox')).toHaveClass('custom-trigger');
        });
    });

    describe('SelectValue', () => {
        it('shows the placeholder when no value is selected', () => {
            renderSelect();
            expect(screen.getByRole('combobox')).toHaveTextContent('Pick a fruit');
        });

        it('shows the selected item text inside the trigger', () => {
            renderSelect({ defaultValue: 'banana' });
            expect(screen.getByRole('combobox')).toHaveTextContent('Banana');
        });
    });

    describe('SelectContent', () => {
        it('opens on trigger click and renders on every item', async () => {
            renderSelect();
            await openSelect();
            expect(screen.getByRole('option', { name: 'Apple' })).toBeInTheDocument();
            expect(screen.getByRole('option', { name: 'Banana' })).toBeInTheDocument();
            expect(screen.getByRole('option', { name: 'Cherry' })).toBeInTheDocument();
        });

        it('renders the label, group and separator slots', async () => {
            renderSelect();
            await openSelect();
            const content = document.querySelector('[data-slot="select-content"]');
            expect(content).not.toBeNull();
            expect(document.querySelector('[data-slot="select-label"]')).toHaveTextContent(
                'Fruits'
            );
            expect(document.querySelector('[data-slot="select-group"]')).not.toBeNull();
            expect(document.querySelector('[data-slot="select-separator"]')).not.toBeNull();
        });

        it('merges a custom className', async () => {
            renderSelect({ contentClassName: 'custom-content' });
            await openSelect();
            expect(document.querySelector('[data-slot="select-content"]')).toHaveClass(
                'custom-content'
            );
        });

        it('renders with the default popper position', async () => {
            renderSelect();
            await openSelect();
            expect(document.querySelector('[data-slot="select-content"]')).not.toBeNull();
        });

        it('renders with position="item-aligned"', async () => {
            // Covers the false branch of `position === 'popper'` in select-content.tsx.
            renderSelect({ position: 'item-aligned' });
            await openSelect();
            expect(document.querySelector('[data-slot="select-content"]')).not.toBeNull();
        });
    });

    describe('SelectItem', () => {
        it('selects the clicked item and updates the trigger', async () => {
            renderSelect();
            const user = await openSelect();
            await user.click(screen.getByRole('option', { name: 'Banana' }));
            await waitFor(() => {
                expect(screen.getByRole('combobox')).toHaveTextContent('Banana');
            });
        });

        it('closes the content after selection', async () => {
            renderSelect();
            const user = await openSelect();
            await user.click(screen.getByRole('option', { name: 'Cherry' }));
            await waitFor(() => {
                expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
            });
        });

        it('renders the item slot inside the content', async () => {
            renderSelect();
            await openSelect();
            expect(document.querySelectorAll('[data-slot="select-item"]').length).toBeGreaterThan(
                0
            );
        });
    });
});
