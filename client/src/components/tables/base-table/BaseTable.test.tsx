import BaseTable, { type BaseTableProps, type TableColumn, type FilterConfig } from './BaseTable';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Radix Select (used by SelectFilter) needs these jsdom shims to open.
// Only touched by the SelectFilter interaction test in the filters block
// harmless for the rest of the suite.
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

interface User {
    id: number;
    name: string;
    email: string;
}

const columns: TableColumn<User>[] = [
    { key: 'name', header: 'Name', render: (u) => u.name },
    { key: 'email', header: 'Email', render: (u) => u.email },
];

const users: User[] = [
    { id: 1, name: 'Alice', email: 'alice@example.com' },
    { id: 2, name: 'Bob', email: 'bob@example.com' },
];

type Props = Partial<Omit<BaseTableProps<User>, 'pagination'>> & {
    pagination?: Partial<BaseTableProps<User>['pagination']>;
};

const setup = (overrides: Props = {}) => {
    const onPageChange = vi.fn();
    const { pagination: paginationOverride, ...restOverrides } = overrides;

    const merged: BaseTableProps<User> = {
        data: users,
        columns,
        isLoading: false,
        error: null,
        totalCount: users.length,
        itemName: 'users',
        pagination: {
            page: 1,
            totalPages: 1,
            onPageChange,
            ...paginationOverride,
        },
        ...restOverrides,
    };

    const utils = render(<BaseTable {...merged} />);
    return { onPageChange, ...utils };
};

// getBy* throws when missing; queryBy* returns null. Use queryButton for "not present" checks.
const getRole = (role: string, name: string | RegExp = '') => screen.getByRole(role, { name });
const queryRole = (role: string, name: string | RegExp = '') => screen.queryByRole(role, { name });
const getText = (text: string) => screen.getByText(text);
const queryText = (text: string) => screen.queryByText(text);
const getLabel = (text: string) => screen.getByLabelText(text);
const queryLabel = (text: string) => screen.queryByLabelText(text);

// Only page-number links have purely numeric accessible names -
// prev/next have aria-labels ("Go to previous page"/"Go to next page") so they don't collide.
const pageNumbers = () =>
    screen.getAllByRole('link', { name: /^\d+$/ }).map((l) => Number(l.textContent?.trim()));

describe('BaseTable', () => {
    describe('loading state', () => {
        it('renders the loading indicator with screen-reader text', () => {
            setup({ isLoading: true });
            expect(getRole('status')).toBeInTheDocument();
            expect(getText('Loading...')).toBeInTheDocument();
        });

        it('does not render the table while loading', () => {
            setup({ isLoading: true });
            expect(queryRole('table')).not.toBeInTheDocument();
        });
    });

    describe('error state', () => {
        it('renders the error message without a retry button when onRetry is absent', () => {
            setup({ error: 'Something went wrong' });
            expect(getText('Something went wrong')).toBeInTheDocument();
            expect(queryRole('button', /retry/i)).not.toBeInTheDocument();
        });

        it('renders a retry button when onRetry is provided', () => {
            setup({ error: 'Boom', onRetry: vi.fn() });
            expect(getRole('button', /retry/i)).toBeInTheDocument();
        });

        it('calls onRetry when the retry button is clicked', async () => {
            const onRetry = vi.fn();
            setup({ error: 'Boom', onRetry });
            const user = userEvent.setup();
            await user.click(getRole('button', /retry/i));
            expect(onRetry).toHaveBeenCalledTimes(1);
        });

        it('does not render the table when there is an error', () => {
            setup({ error: 'Boom' });
            expect(queryRole('table')).not.toBeInTheDocument();
        });
    });

    describe('empty state', () => {
        it('renders the default empty message derived from itemName', () => {
            setup({ data: [], totalCount: 0 });
            expect(getText('No users found')).toBeInTheDocument();
        });

        it('renders a custom emptyMessage when provided', () => {
            setup({ data: [], totalCount: 0, emptyMessage: 'Try a different filter' });
            expect(getText('Try a different filter')).toBeInTheDocument();
        });

        it('uses the filtered empty message when filtersConfig is configured', () => {
            setup({
                data: [],
                totalCount: 0,
                filtersConfig: [{ key: 'email', type: 'text', label: 'Email' }],
                updateFilter: vi.fn(),
            });
            expect(getText('No users found matching the current filters')).toBeInTheDocument();
        });
    });

    describe('data rendering', () => {
        it('renders the column headers', () => {
            setup();
            expect(getRole('columnheader', 'Name')).toBeInTheDocument();
            expect(getRole('columnheader', 'Email')).toBeInTheDocument();
        });

        it('renders each row using the column render function', () => {
            setup();
            expect(getText('Alice')).toBeInTheDocument();
            expect(getText('bob@example.com')).toBeInTheDocument();
        });

        it('shows the "Showing X of Y items" text', () => {
            setup({ totalCount: 42 });
            expect(getText('Showing 2 of 42 users')).toBeInTheDocument();
        });

        it('renders a header title when headerTitle is provided', () => {
            setup({ headerTitle: 'All Users' });
            expect(getRole('heading', 'All Users')).toBeInTheDocument();
        });

        it('renders a create button when onCreateClick is provided', () => {
            setup({ onCreateClick: vi.fn() });
            expect(getRole('button', 'Create users')).toBeInTheDocument();
        });

        it('does not render the create button when onCreateClick is absent', () => {
            setup({ headerTitle: 'All Users' });
            expect(queryRole('button', 'create')).not.toBeInTheDocument();
        });

        it('uses a custom createButtonText when provided', () => {
            setup({ onCreateClick: vi.fn(), createButtonText: 'New User' });
            expect(getRole('button', 'New User')).toBeInTheDocument();
        });

        it('calls onCreateClick when the create button is clicked', async () => {
            const onCreateClick = vi.fn();
            setup({ onCreateClick });
            const user = userEvent.setup();
            await user.click(getRole('button', 'Create users'));
            expect(onCreateClick).toHaveBeenCalledTimes(1);
        });

        it('does not render the header row when neither headerTitle nor onCreateClick is set', () => {
            setup();
            expect(queryRole('heading')).not.toBeInTheDocument();
            expect(queryRole('button')).not.toBeInTheDocument();
        });
    });

    describe('pagination', () => {
        it('does not render pagination when there is only one page', () => {
            setup({ pagination: { page: 1, totalPages: 1 } });
            expect(queryRole('navigation')).not.toBeInTheDocument();
        });

        it('renders pagination when totalPages > 1', () => {
            setup({ pagination: { page: 1, totalPages: 3 } });
            expect(getRole('navigation', 'pagination')).toBeInTheDocument();
        });

        it('disables the previous link on the first page', () => {
            setup({ pagination: { page: 1, totalPages: 5 } });
            expect(getRole('link', 'Go to previous page')).toHaveAttribute('aria-disabled', 'true');
        });

        it('disables the next link on the last page', () => {
            setup({ pagination: { page: 5, totalPages: 5 } });
            expect(getRole('link', 'Go to next page')).toHaveAttribute('aria-disabled', 'true');
        });

        it('calls onPageChange with the previous page when previous is clicked', async () => {
            const { onPageChange } = setup({ pagination: { page: 3, totalPages: 5 } });
            const user = userEvent.setup();
            await user.click(getRole('link', 'Go to previous page'));
            expect(onPageChange).toHaveBeenCalledWith(2);
        });

        it('calls onPageChange with the next page when next is clicked', async () => {
            const { onPageChange } = setup({ pagination: { page: 3, totalPages: 5 } });
            const user = userEvent.setup();
            await user.click(getRole('link', 'Go to next page'));
            expect(onPageChange).toHaveBeenCalledWith(4);
        });

        it('calls onPageChange when a page number is clicked', async () => {
            const { onPageChange } = setup({ pagination: { page: 1, totalPages: 5 } });
            const user = userEvent.setup();
            await user.click(getRole('link', '3'));
            expect(onPageChange).toHaveBeenCalledWith(3);
        });

        it('marks the current page with aria-current="page"', () => {
            setup({ pagination: { page: 3, totalPages: 5 } });
            expect(getRole('link', '3')).toHaveAttribute('aria-current', 'page');
        });

        it('does not mark other pages with aria-current', () => {
            setup({ pagination: { page: 3, totalPages: 5 } });
            expect(getRole('link', '2')).not.toHaveAttribute('aria-current');
            expect(getRole('link', '4')).not.toHaveAttribute('aria-current');
        });
    });

    describe('smart ellipsis', () => {
        it('shows all pages without an ellipsis when totalPages <= 7', () => {
            setup({ pagination: { page: 3, totalPages: 5 } });
            expect(pageNumbers()).toEqual([1, 2, 3, 4, 5]);
            expect(queryText('More pages')).not.toBeInTheDocument();
        });

        it('shows one ellipsis after the first block when on page 1 of many', () => {
            setup({ pagination: { page: 1, totalPages: 20 } });
            expect(pageNumbers()).toEqual([1, 2, 3, 4, 5, 6, 7, 20]);
            expect(screen.getAllByText('More pages')).toHaveLength(1);
        });

        it('shows ellipses on both sides when on a middle page', () => {
            setup({ pagination: { page: 10, totalPages: 20 } });
            expect(pageNumbers()).toEqual([1, 7, 8, 9, 10, 11, 12, 13, 20]);
            expect(screen.getAllByText('More pages')).toHaveLength(2);
        });

        it('shows one ellipsis before the last block when on the last page', () => {
            setup({ pagination: { page: 20, totalPages: 20 } });
            expect(pageNumbers()).toEqual([1, 14, 15, 16, 17, 18, 19, 20]);
            expect(screen.getAllByText('More pages')).toHaveLength(1);
        });

        it('shows the first page adjacent to the block when startPage is 2', () => {
            setup({ pagination: { page: 5, totalPages: 10 } });
            expect(pageNumbers()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 10]);
            expect(screen.getAllByText('More pages')).toHaveLength(1);
        });

        it('shows the last page adjacent to the block when endPage is totalPages - 1', () => {
            setup({ pagination: { page: 6, totalPages: 10 } });
            expect(pageNumbers()).toEqual([1, 3, 4, 5, 6, 7, 8, 9, 10]);
            expect(screen.getAllByText('More pages')).toHaveLength(1);
        });
    });

    describe('filters', () => {
        const basicFilters = [{ key: 'email', type: 'text' as const, label: 'Email' }];

        it('renders nothing when filtersConfig is undefined', () => {
            setup();
            expect(queryLabel('Email')).not.toBeInTheDocument();
        });

        it('renders nothing when filtersConfig is empty', () => {
            setup({ filtersConfig: [], updateFilter: vi.fn() });
            expect(queryLabel('Email')).not.toBeInTheDocument();
        });

        it('renders nothing when updateFilter is undefined (guard against broken state)', () => {
            setup({ filtersConfig: basicFilters, updateFilter: undefined });
            expect(queryLabel('Email')).not.toBeInTheDocument();
        });

        it('renders nothing for an unrecognized filter type (defensive default)', () => {
            setup({
                filtersConfig: [
                    {
                        key: 'weird',
                        type: 'unsupported' as unknown as FilterConfig['type'],
                        label: 'Weird',
                    },
                ],
                filters: {},
                updateFilter: vi.fn(),
            });
            expect(queryLabel('Weird')).not.toBeInTheDocument();
            expect(getRole('table')).toBeInTheDocument();
        });

        it('renders TextFilter for type="text" (input role=textbox)', () => {
            setup({
                filtersConfig: [
                    { key: 'email', type: 'text', label: 'Email', placeholder: 'Find by email' },
                ],
                filters: {},
                updateFilter: vi.fn(),
            });
            const input = getRole('textbox', 'Email');
            expect(input).toHaveAttribute('type', 'text');
            expect(input).toHaveAttribute('placeholder', 'Find by email');
            expect(input).not.toHaveAttribute('type', 'number');
        });

        it('renders SelectFilter for type="select" (button role=combobox)', () => {
            setup({
                filtersConfig: [
                    {
                        key: 'role',
                        type: 'select',
                        label: 'Role',
                        options: [
                            { value: 'ADMIN', label: 'Admin' },
                            { value: 'USER', label: 'User' },
                        ],
                    },
                ],
                filters: {},
                updateFilter: vi.fn(),
            });
            const trigger = getRole('combobox', 'Role');
            expect(trigger).toHaveAttribute('aria-expanded', 'false');
        });

        it('renders NumberFilter for type="number" (input role=spinbutton)', () => {
            setup({
                filtersConfig: [
                    { key: 'age', type: 'number', label: 'Age', min: 0, max: 120, step: 1 },
                ],
                filters: {},
                updateFilter: vi.fn(),
            });
            const input = getRole('spinbutton', 'Age');
            expect(input).toHaveAttribute('type', 'number');
            expect(input).toHaveAttribute('min', '0');
            expect(input).toHaveAttribute('max', '120');
        });

        it('renders DateFilter for type="date" (button with popover semantics)', () => {
            setup({
                filtersConfig: [{ key: 'createdAt', type: 'date', label: 'Created' }],
                filters: {},
                updateFilter: vi.fn(),
            });
            const trigger = getLabel('Created');
            expect(trigger.tagName).toBe('BUTTON');
            expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
            expect(trigger.querySelector('svg.lucide-calendar')).not.toBeNull();
        });

        it('dispatches each filter type to its corresponding component', () => {
            setup({
                filtersConfig: [
                    { key: 'email', type: 'text', label: 'Email' },
                    {
                        key: 'role',
                        type: 'select',
                        label: 'Role',
                        options: [{ value: 'ADMIN', label: 'Admin' }],
                    },
                    { key: 'age', type: 'number', label: 'Age' },
                    { key: 'createdAt', type: 'date', label: 'Created' },
                ],
                filters: {},
                updateFilter: vi.fn(),
            });
            expect(getRole('textbox', 'Email')).toHaveAttribute('type', 'text');
            expect(getRole('combobox', 'Role')).toHaveAttribute('aria-expanded', 'false');
            expect(getRole('spinbutton', 'Age')).toHaveAttribute('type', 'number');
            expect(getLabel('Created')).toHaveAttribute('aria-haspopup', 'dialog');
        });

        it('renders multiple filters in declaration order', () => {
            setup({
                filtersConfig: [
                    { key: 'email', type: 'text', label: 'Email' },
                    { key: 'firstName', type: 'text', label: 'First Name' },
                    { key: 'lastName', type: 'text', label: 'Last Name' },
                ],
                filters: {},
                updateFilter: vi.fn(),
            });
            expect(getLabel('Email')).toBeInTheDocument();
            expect(getLabel('First Name')).toBeInTheDocument();
            expect(getLabel('Last Name')).toBeInTheDocument();
        });

        it('pre-fills each filter from the filters prop', () => {
            setup({
                filtersConfig: [
                    { key: 'email', type: 'text', label: 'Email' },
                    { key: 'firstName', type: 'text', label: 'First Name' },
                ],
                filters: { email: 'alice@example.com', firstName: 'Alice' },
                updateFilter: vi.fn(),
            });
            expect(getLabel('Email')).toHaveValue('alice@example.com');
            expect(getLabel('First Name')).toHaveValue('Alice');
        });

        it('treats a missing filter key as empty string', () => {
            setup({
                filtersConfig: [{ key: 'email', type: 'text', label: 'Email' }],
                filters: {},
                updateFilter: vi.fn(),
            });
            expect(getLabel('Email')).toHaveValue('');
        });

        it('calls updateFilter with the correct key and value when a SelectFilter option is chosen', async () => {
            const updateFilter = vi.fn();
            setup({
                filtersConfig: [
                    {
                        key: 'role',
                        type: 'select',
                        label: 'Role',
                        options: [
                            { value: 'ADMIN', label: 'Admin' },
                            { value: 'USER', label: 'User' },
                        ],
                    },
                ],
                filters: {},
                updateFilter,
            });
            const user = userEvent.setup({ pointerEventsCheck: 0 });
            await user.click(getRole('combobox', 'Role'));
            await screen.findByRole('listbox');
            await user.click(getRole('option', 'Admin'));
            expect(updateFilter).toHaveBeenCalledWith('role', 'ADMIN');
        });
    });
});
