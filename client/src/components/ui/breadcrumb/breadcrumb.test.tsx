import BreadcrumbSeparator from './breadcrumb-separator';
import { render, screen } from '@testing-library/react';
import BreadcrumbEllipsis from './breadcrumb-ellipsis';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import BreadcrumbList from './breadcrumb-list';
import BreadcrumbItem from './breadcrumb-item';
import BreadcrumbLink from './breadcrumb-link';
import BreadcrumbPage from './breadcrumb-page';
import Breadcrumb from './breadcrumb';

describe('Breadcrumb', () => {
    describe('Breadcrumb (root)', () => {
        it('renders a nav with aria-label="breadcrumb" and data-slot', () => {
            render(<Breadcrumb />);
            const nav = screen.getByRole('navigation', { name: 'breadcrumb' });
            expect(nav.tagName).toBe('NAV');
            expect(nav).toHaveAttribute('data-slot', 'breadcrumb');
        });

        it('merges a custom className', () => {
            render(<Breadcrumb className="my-custom" />);
            expect(screen.getByRole('navigation')).toHaveClass('my-custom');
        });

        it('forwards arbitrary props to the nav element', () => {
            render(<Breadcrumb data-testid="crumb" id="crumb-nav" />);
            expect(screen.getByTestId('crumb')).toHaveAttribute('id', 'crumb-nav');
        });
    });

    describe('BreadcrumbList', () => {
        it('renders an ordered list with data-slot', () => {
            render(<BreadcrumbList data-testid="list" />);
            const list = screen.getByTestId('list');
            expect(list.tagName).toBe('OL');
            expect(list).toHaveAttribute('data-slot', 'breadcrumb-list');
        });

        it('applies the default layout classes', () => {
            render(<BreadcrumbList data-testid="list" />);
            const list = screen.getByTestId('list');
            expect(list).toHaveClass('flex');
            expect(list).toHaveClass('flex-wrap');
            expect(list).toHaveClass('items-center');
            expect(list).toHaveClass('text-muted-foreground');
        });

        it('merges a custom className with the defaults', () => {
            render(<BreadcrumbList className="my-custom" data-testid="list" />);
            const list = screen.getByTestId('list');
            expect(list).toHaveClass('my-custom');
            expect(list).toHaveClass('flex');
        });
    });

    describe('BreadcrumbItem', () => {
        it('renders an li with data-slot', () => {
            render(<BreadcrumbItem data-testid="item" />);
            const item = screen.getByTestId('item');
            expect(item.tagName).toBe('LI');
            expect(item).toHaveAttribute('data-slot', 'breadcrumb-item');
        });

        it('applies the default layout classes', () => {
            render(<BreadcrumbItem data-testid="item" />);
            const item = screen.getByTestId('item');
            expect(item).toHaveClass('inline-flex');
            expect(item).toHaveClass('items-center');
            expect(item).toHaveClass('gap-1.5');
        });

        it('merges a custom className', () => {
            render(<BreadcrumbItem className="my-custom" data-testid="item" />);
            expect(screen.getByTestId('item')).toHaveClass('my-custom');
        });
    });

    describe('BreadcrumbLink', () => {
        it('renders an anchor by default', () => {
            render(<BreadcrumbLink href="/home">Home</BreadcrumbLink>);
            const link = screen.getByRole('link', { name: 'Home' });
            expect(link.tagName).toBe('A');
            expect(link).toHaveAttribute('href', '/home');
            expect(link).toHaveAttribute('data-slot', 'breadcrumb-link');
        });

        it('applies the default hover and transition classes', () => {
            render(<BreadcrumbLink href="/home">Home</BreadcrumbLink>);
            const link = screen.getByRole('link');
            expect(link).toHaveClass('hover:text-foreground');
            expect(link).toHaveClass('transition-colors');
        });

        it('merges a custom className', () => {
            render(
                <BreadcrumbLink href="/" className="my-custom">
                    Home
                </BreadcrumbLink>
            );
            expect(screen.getByRole('link')).toHaveClass('my-custom');
        });

        it('forwards onClick', async () => {
            const onClick = vi.fn();
            const user = userEvent.setup();
            render(
                <BreadcrumbLink href="/" onClick={onClick}>
                    Home
                </BreadcrumbLink>
            );
            await user.click(screen.getByRole('link'));
            expect(onClick).toHaveBeenCalledTimes(1);
        });

        it('with asChild, renders the child element with the wrapper slot merged in', () => {
            render(
                <BreadcrumbLink asChild className="my-custom">
                    <button>Home</button>
                </BreadcrumbLink>
            );
            const button = screen.getByRole('button', { name: 'Home' });
            expect(button).toHaveAttribute('data-slot', 'breadcrumb-link');
            expect(button).toHaveClass('my-custom');
            // Both the wrapper's and the child's classNames are present.
            expect(button).toHaveClass('hover:text-foreground');
        });

        it('with asChild, preserves the child onClick', async () => {
            const onClick = vi.fn();
            const user = userEvent.setup();
            render(
                <BreadcrumbLink asChild>
                    <button onClick={onClick}>Home</button>
                </BreadcrumbLink>
            );
            await user.click(screen.getByRole('button'));
            expect(onClick).toHaveBeenCalledTimes(1);
        });
    });

    describe('BreadcrumbPage', () => {
        it('renders a span with role="link", aria-disabled, and aria-current="page"', () => {
            render(<BreadcrumbPage>Current</BreadcrumbPage>);
            const page = screen.getByText('Current');
            expect(page.tagName).toBe('SPAN');
            expect(page).toHaveAttribute('role', 'link');
            expect(page).toHaveAttribute('aria-disabled', 'true');
            expect(page).toHaveAttribute('aria-current', 'page');
            expect(page).toHaveAttribute('data-slot', 'breadcrumb-page');
        });

        it('applies the default foreground classes', () => {
            render(<BreadcrumbPage>Current</BreadcrumbPage>);
            const page = screen.getByText('Current');
            expect(page).toHaveClass('text-foreground');
            expect(page).toHaveClass('font-normal');
        });

        it('merges a custom className', () => {
            render(<BreadcrumbPage className="my-custom">Current</BreadcrumbPage>);
            expect(screen.getByText('Current')).toHaveClass('my-custom');
        });
    });

    describe('BreadcrumbSeparator', () => {
        it('renders the default ChevronRight icon when no children are given', () => {
            render(<BreadcrumbSeparator data-testid="sep" />);
            const sep = screen.getByTestId('sep');
            expect(sep.tagName).toBe('LI');
            expect(sep).toHaveAttribute('role', 'presentation');
            expect(sep).toHaveAttribute('aria-hidden', 'true');
            expect(sep).toHaveAttribute('data-slot', 'breadcrumb-separator');
            expect(sep.querySelector('svg.lucide-chevron-right')).not.toBeNull();
        });

        it('renders custom children when provided (overrides the default icon)', () => {
            render(<BreadcrumbSeparator data-testid="sep">/</BreadcrumbSeparator>);
            const sep = screen.getByTestId('sep');
            expect(sep).toHaveTextContent('/');
            expect(sep.querySelector('svg.lucide-chevron-right')).toBeNull();
        });

        it('merges a custom className with the icon sizing rule', () => {
            render(<BreadcrumbSeparator className="my-custom" data-testid="sep" />);
            const sep = screen.getByTestId('sep');
            expect(sep).toHaveClass('my-custom');
            expect(sep).toHaveClass('[&>svg]:size-3.5');
        });
    });

    describe('BreadcrumbEllipsis', () => {
        it('renders with role="presentation", aria-hidden, and data-slot', () => {
            render(<BreadcrumbEllipsis data-testid="ell" />);
            const ell = screen.getByTestId('ell');
            expect(ell.tagName).toBe('SPAN');
            expect(ell).toHaveAttribute('role', 'presentation');
            expect(ell).toHaveAttribute('aria-hidden', 'true');
            expect(ell).toHaveAttribute('data-slot', 'breadcrumb-ellipsis');
        });

        it('renders the MoreHorizontal icon and the screen-reader label', () => {
            const { container } = render(<BreadcrumbEllipsis />);
            expect(container.querySelector('svg.lucide-ellipsis')).not.toBeNull();
            expect(screen.getByText('More.')).toHaveClass('sr-only');
        });

        it('merges a custom className with the default size classes', () => {
            render(<BreadcrumbEllipsis className="my-custom" data-testid="ell" />);
            const ell = screen.getByTestId('ell');
            expect(ell).toHaveClass('my-custom');
            expect(ell).toHaveClass('flex');
            expect(ell).toHaveClass('size-9');
        });
    });

    describe('composition', () => {
        it('renders a complete breadcrumb trail with all subcomponents', () => {
            render(
                <Breadcrumb>
                    <BreadcrumbList>
                        <BreadcrumbItem>
                            <BreadcrumbLink href="/">Home</BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbLink href="/users">Users</BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbEllipsis />
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbPage>Admin</BreadcrumbPage>
                        </BreadcrumbItem>
                    </BreadcrumbList>
                </Breadcrumb>
            );
            expect(screen.getByRole('navigation', { name: 'breadcrumb' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
            expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/users');
            expect(screen.getByText('Admin')).toHaveAttribute('aria-current', 'page');
            expect(screen.getByText('More.')).toBeInTheDocument();
            // Three separators, all decorative.
            const separators = document.querySelectorAll('[data-slot="breadcrumb-separator"]');
            expect(separators).toHaveLength(3);
            for (const sep of Array.from(separators)) {
                expect(sep).toHaveAttribute('aria-hidden', 'true');
            }
        });
    });
});
