import ToggleGroup, { ToggleGroupContext } from './toggle-group';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { useContext } from 'react';

const ContextReader = () => {
    const ctx = useContext(ToggleGroupContext);
    return (
        <span data-testid="ctx">
            {ctx.variant ?? 'undefined'}|{ctx.size ?? 'undefined'}
        </span>
    );
};

const getGroup = () => document.querySelector('[data-slot="toggle-group"]')!;

describe('ToggleGroup', () => {
    describe('rendering', () => {
        it('renders with data-slot="toggle-group"', () => {
            render(
                <ToggleGroup type="single">
                    <span>x</span>
                </ToggleGroup>
            );
            expect(getGroup()).not.toBeNull();
        });

        it('omits data-variant and data-size when neither prop is provided', () => {
            render(
                <ToggleGroup type="single">
                    <span>x</span>
                </ToggleGroup>
            );
            const group = getGroup();
            expect(group).not.toHaveAttribute('data-variant');
            expect(group).not.toHaveAttribute('data-size');
        });

        it('reflects variant and size on data attributes', () => {
            render(
                <ToggleGroup type="single" variant="outline" size="sm">
                    <span>x</span>
                </ToggleGroup>
            );
            const group = getGroup();
            expect(group).toHaveAttribute('data-variant', 'outline');
            expect(group).toHaveAttribute('data-size', 'sm');
        });

        it('applies the base root classes plus the outline-variant class', () => {
            // `data-[variant=outline]:shadow-xs` is always present in the className string;
            // it only takes effect visually when data-variant resolves to "outline".
            // Asserting on both the class and the attribute documents that contract.
            render(
                <ToggleGroup type="single" variant="outline">
                    <span>x</span>
                </ToggleGroup>
            );
            const group = getGroup();
            expect(group).toHaveClass('group/toggle-group');
            expect(group).toHaveClass('flex');
            expect(group).toHaveClass('w-fit');
            expect(group).toHaveClass('items-center');
            expect(group).toHaveClass('rounded-md');
            expect(group).toHaveClass('data-[variant=outline]:shadow-xs');
            expect(group).toHaveAttribute('data-variant', 'outline');
        });

        it('merges a custom className with the base classes', () => {
            render(
                <ToggleGroup type="single" className="my-custom">
                    <span>x</span>
                </ToggleGroup>
            );
            const group = getGroup();
            expect(group).toHaveClass('my-custom');
            expect(group).toHaveClass('group/toggle-group');
        });

        it('renders its children', () => {
            render(
                <ToggleGroup type="single">
                    <span data-testid="child">hello</span>
                </ToggleGroup>
            );
            expect(screen.getByTestId('child')).toHaveTextContent('hello');
        });
    });

    describe('ToggleGroupContext', () => {
        it('defaults to { variant: "default", size: "default" } outside any ToggleGroup', () => {
            // Exercises the createContext default value.
            render(<ContextReader />);
            expect(screen.getByTestId('ctx')).toHaveTextContent('default|default');
        });

        it('provides the variant and size passed to ToggleGroup', () => {
            render(
                <ToggleGroup type="single" variant="outline" size="lg">
                    <ContextReader />
                </ToggleGroup>
            );
            expect(screen.getByTestId('ctx')).toHaveTextContent('outline|lg');
        });

        it('provides undefined values when ToggleGroup omits them', () => {
            // This is the contract ToggleGroupItem relies on:
            // the Provider is always mounted, but its values can be undefined,
            // which is what makes `context.variant || variant` fall through to the item prop.
            render(
                <ToggleGroup type="single">
                    <ContextReader />
                </ToggleGroup>
            );
            expect(screen.getByTestId('ctx')).toHaveTextContent('undefined|undefined');
        });
    });
});
