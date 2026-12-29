import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ComponentProps } from 'react';
import Calendar from './calendar';

beforeAll(() => {
    // react-day-picker touches these through layout effects; jsdom lacks both.
    if (!globalThis.ResizeObserver) {
        // noinspection JSUnusedGlobalSymbols
        globalThis.ResizeObserver = class {
            observe() {}
            unobserve() {}
            disconnect() {}
        };
    }
    if (!window.matchMedia) {
        window.matchMedia = vi.fn().mockImplementation((query: string) => ({
            matches: false,
            media: query,
            onchange: null,
            addListener: vi.fn(),
            removeListener: vi.fn(),
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            dispatchEvent: vi.fn(),
        }));
    }
});

// Pin the starting month so navigation assertions are deterministic.
const JAN_2025 = new Date(2025, 0, 15);

// Calendar's props are a discriminated union on `mode`;
// extract the single branch so spreading overrides survives TypeScript's union check
type SingleCalendarProps = Extract<
    ComponentProps<typeof Calendar>,
    { mode: 'single'; required?: false }
>;
type CalendarOverrides = Partial<Omit<SingleCalendarProps, 'mode'>>;

const renderCalendar = (props: CalendarOverrides = {}) =>
    render(<Calendar mode="single" defaultMonth={JAN_2025} {...props} />);

describe('Calendar', () => {
    describe('rendering', () => {
        it('renders the current month caption', () => {
            const { container } = renderCalendar();
            expect(container.textContent).toMatch(/january\s+2025/i);
        });

        it('renders one button per visible day', () => {
            renderCalendar();
            expect(screen.getAllByRole('gridcell').length).toBeGreaterThan(0);
        });

        it('merges a className onto the rdp root', () => {
            const { container } = renderCalendar({ className: 'my-custom-calendar' });
            const root = container.querySelector('.rdp-root');
            expect(root).not.toBeNull();
            expect(root).toHaveClass('my-custom-calendar');
            expect(root).toHaveClass('p-3');
        });
    });

    describe('navigation', () => {
        it('navigates to the previous month when the previous button is clicked', async () => {
            const user = userEvent.setup();
            const { container } = renderCalendar();
            await user.click(screen.getByRole('button', { name: /previous/i }));
            expect(container.textContent).toMatch(/december\s+2024/i);
            expect(container.textContent).not.toMatch(/january\s+2025/i);
        });

        it('navigates to the next month when the next button is clicked', async () => {
            const user = userEvent.setup();
            const { container } = renderCalendar();
            await user.click(screen.getByRole('button', { name: /next/i }));
            expect(container.textContent).toMatch(/february\s+2025/i);
        });

        it('round-trips back to the starting month', async () => {
            const user = userEvent.setup();
            const { container } = renderCalendar();
            await user.click(screen.getByRole('button', { name: /next/i }));
            await user.click(screen.getByRole('button', { name: /previous/i }));
            expect(container.textContent).toMatch(/january\s+2025/i);
        });
    });

    describe('showOutsideDays', () => {
        it('renders outside days by default', () => {
            const { container } = renderCalendar();
            expect(container.querySelectorAll('[data-outside="true"]').length).toBeGreaterThan(0);
        });

        it('does not render outside days when showOutsideDays is false', () => {
            const { container } = renderCalendar({ showOutsideDays: false });
            // Buttons for the previous/next month are dropped entirely
            expect(container.querySelectorAll('button[data-outside="true"]')).toHaveLength(0);
        });
    });

    describe('className override', () => {
        it('replaces a default classNames entry with a custom one (shadcn spread semantics)', () => {
            // The spread `...classNames` inside the classNames object replaces the
            // entire key — it does not merge with the defaults. This test pins that
            // behavior so nobody "fixes" it into a merge and changes the visual result.
            const { container } = renderCalendar({ classNames: { day: 'my-custom-day' } });
            const customDays = container.querySelectorAll('.my-custom-day');
            expect(customDays.length).toBeGreaterThan(0);
            for (const day of Array.from(customDays)) {
                // None of the default `day` classes leaked through.
                expect(day).not.toHaveClass('size-8');
                expect(day).not.toHaveClass('font-normal');
                expect(day).not.toHaveClass('aria-selected:opacity-100');
            }
        });
    });

    describe('mode', () => {
        it('renders with mode="range" (covers the range branch of the cell classNames)', () => {
            // The `cell` classNames uses a `props.mode == 'range'` ternary.
            // Rendering in range mode exercises the true branch; nothing else to
            // assert beyond "it still works" — the class names are CSS-only.
            const { container } = render(<Calendar mode="range" defaultMonth={JAN_2025} />);
            expect(screen.getAllByRole('gridcell').length).toBeGreaterThan(0);
            expect(container.textContent).toMatch(/january\s+2025/i);
        });

        it('renders with mode="multiple"', () => {
            render(<Calendar mode="multiple" defaultMonth={JAN_2025} />);
            expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();
        });
    });
});
