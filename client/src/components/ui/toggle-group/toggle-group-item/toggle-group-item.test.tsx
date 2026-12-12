import { render, screen } from '@testing-library/react';
import { useState, type ComponentProps } from 'react';
import userEvent from '@testing-library/user-event';
import ToggleGroupItem from './toggle-group-item';
import { describe, it, expect, vi } from 'vitest';
import ToggleGroup from '../toggle-group';

type SingleToggleGroupProps = Extract<ComponentProps<typeof ToggleGroup>, { type: 'single' }>;
type GroupOverrides = Partial<Omit<SingleToggleGroupProps, 'type' | 'children'>>;

const renderGroup = (
    groupProps: GroupOverrides = {},
    itemProps: Partial<ComponentProps<typeof ToggleGroupItem>> = {}
) =>
    render(
        <ToggleGroup type="single" {...groupProps}>
            <ToggleGroupItem value="a" {...itemProps}>
                A
            </ToggleGroupItem>
        </ToggleGroup>
    );

const getItem = () => document.querySelector('[data-slot="toggle-group-item"]')!;

describe('ToggleGroupItem', () => {
    describe('rendering', () => {
        it('renders with data-slot="toggle-group-item"', () => {
            renderGroup();
            expect(getItem()).not.toBeNull();
        });

        it('applies the base group-item classes', () => {
            renderGroup();
            const item = getItem();
            expect(item).toHaveClass('min-w-0');
            expect(item).toHaveClass('flex-1');
            expect(item).toHaveClass('shrink-0');
            expect(item).toHaveClass('rounded-none');
            expect(item).toHaveClass('shadow-none');
        });

        it('merges a custom className with the base classes', () => {
            renderGroup({}, { className: 'my-custom' });
            const item = getItem();
            expect(item).toHaveClass('my-custom');
            expect(item).toHaveClass('min-w-0');
        });
    });

    describe('variant / size resolution', () => {
        it('uses the group context when the item does not override it', () => {
            renderGroup({ variant: 'outline', size: 'sm' });
            const item = getItem();
            expect(item).toHaveAttribute('data-variant', 'outline');
            expect(item).toHaveAttribute('data-size', 'sm');
            // CVA classes follow the resolved value:
            expect(item).toHaveClass('border');
            expect(item).toHaveClass('border-input');
            expect(item).toHaveClass('h-8');
        });

        it('falls through to item props when the group omits them', () => {
            // context.variant === undefined → `context.variant || variant` picks the prop.
            renderGroup({}, { variant: 'outline', size: 'lg' });
            const item = getItem();
            expect(item).toHaveAttribute('data-variant', 'outline');
            expect(item).toHaveAttribute('data-size', 'lg');
            expect(item).toHaveClass('border-input');
            expect(item).toHaveClass('h-10');
        });

        it('prefers the group context when both context and item props are set', () => {
            // Documents `context.variant || variant` precedence — context wins.
            // If someone "fixes" this to prefer the item, this test catches the regression
            // and forces an explicit decision rather than a silent behavior change.
            renderGroup({ variant: 'outline', size: 'sm' }, { variant: 'default', size: 'lg' });
            const item = getItem();
            expect(item).toHaveAttribute('data-variant', 'outline');
            expect(item).toHaveAttribute('data-size', 'sm');
        });

        it('uses CVA defaults when neither context nor item prop is set', () => {
            renderGroup();
            const item = getItem();
            expect(item).not.toHaveAttribute('data-variant');
            expect(item).not.toHaveAttribute('data-size');
            // CVA default classes still apply
            expect(item).toHaveClass('bg-transparent');
            expect(item).toHaveClass('h-9');
        });
    });

    describe('selection (single)', () => {
        it('marks the clicked item as data-state="on"', async () => {
            const user = userEvent.setup();
            renderGroup();
            const item = getItem();
            expect(item).toHaveAttribute('data-state', 'off');
            await user.click(item);
            expect(item).toHaveAttribute('data-state', 'on');
        });

        it('replaces the selected item when a different one is clicked', async () => {
            const user = userEvent.setup();
            render(
                <ToggleGroup type="single">
                    <ToggleGroupItem value="a">A</ToggleGroupItem>
                    <ToggleGroupItem value="b">B</ToggleGroupItem>
                </ToggleGroup>
            );
            const [a, b] = screen.getAllByRole('radio');
            await user.click(a);
            expect(a).toHaveAttribute('data-state', 'on');
            expect(b).toHaveAttribute('data-state', 'off');
            await user.click(b);
            expect(a).toHaveAttribute('data-state', 'off');
            expect(b).toHaveAttribute('data-state', 'on');
        });

        it('unpresses the selected item when clicked again', async () => {
            const user = userEvent.setup();
            renderGroup();
            const item = getItem();
            await user.click(item);
            expect(item).toHaveAttribute('data-state', 'on');
            await user.click(item);
            expect(item).toHaveAttribute('data-state', 'off');
        });

        it('fires onValueChange with the new value', async () => {
            const onValueChange = vi.fn();
            const user = userEvent.setup();
            renderGroup({ onValueChange });
            const item = getItem();
            await user.click(item);
            expect(onValueChange).toHaveBeenLastCalledWith('a');
            await user.click(item);
            expect(onValueChange).toHaveBeenLastCalledWith('');
        });
    });

    describe('selection (multiple)', () => {
        it('adds each clicked item to the pressed set', async () => {
            const user = userEvent.setup();
            render(
                <ToggleGroup type="multiple">
                    <ToggleGroupItem value="a">A</ToggleGroupItem>
                    <ToggleGroupItem value="b">B</ToggleGroupItem>
                </ToggleGroup>
            );
            const [a, b] = screen.getAllByRole('button');
            await user.click(a);
            await user.click(b);
            expect(a).toHaveAttribute('data-state', 'on');
            expect(b).toHaveAttribute('data-state', 'on');
        });

        it('unpresses an already-pressed item', async () => {
            const user = userEvent.setup();
            render(
                <ToggleGroup type="multiple">
                    <ToggleGroupItem value="a">A</ToggleGroupItem>
                </ToggleGroup>
            );
            const a = screen.getByRole('button');
            await user.click(a);
            expect(a).toHaveAttribute('data-state', 'on');
            await user.click(a);
            expect(a).toHaveAttribute('data-state', 'off');
        });

        it('fires onValueChange with the current array', async () => {
            const onValueChange = vi.fn();
            const user = userEvent.setup();
            render(
                <ToggleGroup type="multiple" onValueChange={onValueChange}>
                    <ToggleGroupItem value="a">A</ToggleGroupItem>
                    <ToggleGroupItem value="b">B</ToggleGroupItem>
                </ToggleGroup>
            );
            const [a, b] = screen.getAllByRole('button');
            await user.click(a);
            expect(onValueChange).toHaveBeenLastCalledWith(['a']);
            await user.click(b);
            expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b']);
        });
    });

    describe('controlled', () => {
        const Controlled = () => {
            const [value, setValue] = useState('a');
            return (
                <ToggleGroup type="single" value={value} onValueChange={setValue}>
                    <ToggleGroupItem value="a">A</ToggleGroupItem>
                    <ToggleGroupItem value="b">B</ToggleGroupItem>
                </ToggleGroup>
            );
        };

        it('honors the controlled value and updates on click', async () => {
            const user = userEvent.setup();
            render(<Controlled />);
            const [a, b] = screen.getAllByRole('radio');
            expect(a).toHaveAttribute('data-state', 'on');
            expect(b).toHaveAttribute('data-state', 'off');
            await user.click(b);
            expect(a).toHaveAttribute('data-state', 'off');
            expect(b).toHaveAttribute('data-state', 'on');
        });
    });

    describe('disabled', () => {
        it('disables every item when the group is disabled', () => {
            render(
                <ToggleGroup type="single" disabled>
                    <ToggleGroupItem value="a">A</ToggleGroupItem>
                    <ToggleGroupItem value="b">B</ToggleGroupItem>
                </ToggleGroup>
            );
            for (const item of screen.getAllByRole('radio')) {
                expect(item).toBeDisabled();
            }
        });

        it('does not toggle or fire onValueChange when the group is disabled', async () => {
            const onValueChange = vi.fn();
            const user = userEvent.setup();
            render(
                <ToggleGroup type="single" disabled onValueChange={onValueChange}>
                    <ToggleGroupItem value="a">A</ToggleGroupItem>
                </ToggleGroup>
            );
            const item = screen.getByRole('radio');
            await user.click(item);
            expect(onValueChange).not.toHaveBeenCalled();
            expect(item).toHaveAttribute('data-state', 'off');
        });

        it('disables a single item without disabling the group', () => {
            render(
                <ToggleGroup type="single">
                    <ToggleGroupItem value="a">A</ToggleGroupItem>
                    <ToggleGroupItem value="b" disabled>
                        B
                    </ToggleGroupItem>
                </ToggleGroup>
            );
            const [a, b] = screen.getAllByRole('radio');
            expect(a).not.toBeDisabled();
            expect(b).toBeDisabled();
        });
    });
});
