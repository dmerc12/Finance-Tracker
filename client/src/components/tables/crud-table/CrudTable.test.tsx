import CrudTable, { type CrudTableProps } from './CrudTable';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import type { TableColumn } from '../base-table';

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

type Props = Partial<Omit<CrudTableProps<User>, 'pagination'>> & {
    pagination?: Partial<CrudTableProps<User>['pagination']>;
};

const setup = (overrides: Props = {}) => {
    const onPageChange = vi.fn();
    const onEditItem = vi.fn();
    const onDeleteItem = vi.fn();
    const { pagination: paginationOverride, ...restOverrides } = overrides;

    const merged: CrudTableProps<User> = {
        data: users,
        columns,
        isLoading: false,
        error: null,
        totalCount: users.length,
        itemName: 'users',
        pagination: { page: 1, totalPages: 1, onPageChange, ...paginationOverride },
        canEdit: true,
        canDelete: true,
        onEditItem,
        onDeleteItem,
        createModal: null,
        editModal: null,
        deleteModal: null,
        ...restOverrides,
    };

    const utils = render(<CrudTable {...merged} />);
    return { onPageChange, onEditItem, onDeleteItem, ...utils };
};

const getRole = (role: string, name?: string | RegExp) =>
    screen.getByRole(role, name !== undefined ? { name } : undefined);
const queryRole = (role: string, name?: string | RegExp) =>
    screen.queryByRole(role, name !== undefined ? { name } : undefined);
const getAllRole = (role: string, name?: string | RegExp) =>
    screen.getAllByRole(role, name !== undefined ? { name } : undefined);
const getTestId = (testId: string) => screen.getByTestId(testId);
const getText = (text: string) => screen.getByText(text);

describe('CrudTable', () => {
    describe('actions column presence', () => {
        it('appends an Actions column when canEdit is true', () => {
            setup({ canEdit: true, canDelete: false });
            expect(getRole('columnheader', 'Actions')).toBeInTheDocument();
        });

        it('appends an Actions column when canDelete is true', () => {
            setup({ canEdit: false, canDelete: true });
            expect(getRole('columnheader', 'Actions')).toBeInTheDocument();
        });

        it('omits the Actions column when both canEdit and canDelete are false', () => {
            setup({ canEdit: false, canDelete: false });
            expect(queryRole('columnheader', 'Actions')).not.toBeInTheDocument();
        });

        it('uses a custom actionColumnHeader when provided', () => {
            setup({ actionColumnHeader: 'Manage' });
            expect(getRole('columnheader', 'Manage')).toBeInTheDocument();
        });

        it('appends the actions column after the data columns', () => {
            setup();
            const headers = getAllRole('columnheader').map((h) => h.textContent);
            expect(headers).toEqual(['Name', 'Email', 'Actions']);
        });
    });

    describe('actions column content', () => {
        it('renders Edit and Delete buttons for each row when both booleans are true', () => {
            setup({ canEdit: true, canDelete: true });
            expect(getAllRole('button', 'Edit')).toHaveLength(2);
            expect(getAllRole('button', 'Delete')).toHaveLength(2);
        });

        it('renders only Edit buttons when canDelete is false', () => {
            setup({ canEdit: true, canDelete: false });
            expect(getAllRole('button', 'Edit')).toHaveLength(2);
            expect(queryRole('button', 'Delete')).not.toBeInTheDocument();
        });

        it('renders only Delete buttons when canEdit is false', () => {
            setup({ canEdit: false, canDelete: true });
            expect(getAllRole('button', 'Delete')).toHaveLength(2);
            expect(queryRole('button', 'Edit')).not.toBeInTheDocument();
        });

        it('evaluates canEdit as a predicate per item', () => {
            setup({
                canEdit: (u) => u.name === 'Alice',
                canDelete: false,
            });
            const editButtons = getAllRole('button', 'Edit');
            expect(editButtons).toHaveLength(1);
        });

        it('evaluates canDelete as a predicate per item', () => {
            setup({
                canEdit: false,
                canDelete: (u) => u.id === 2,
            });
            const deleteButtons = getAllRole('button', 'Delete');
            expect(deleteButtons).toHaveLength(1);
        });

        it('renders nothing in a row where both predicates return false', () => {
            setup({
                canEdit: (u) => u.name === 'Alice',
                canDelete: (u) => u.name === 'Alice',
            });
            expect(getAllRole('button', 'Edit')).toHaveLength(1);
            expect(getAllRole('button', 'Delete')).toHaveLength(1);
        });
    });

    describe('callbacks', () => {
        it('calls onEditItem with the row item when Edit is clicked', async () => {
            const { onEditItem, onDeleteItem } = setup();
            const user = userEvent.setup();
            await user.click(getAllRole('button', 'Edit')[0]);
            expect(onEditItem).toHaveBeenCalledWith(users[0]);
            expect(onDeleteItem).not.toHaveBeenCalled();
        });

        it('calls onDeleteItem with the row item when Delete is clicked', async () => {
            const { onEditItem, onDeleteItem } = setup();
            const user = userEvent.setup();
            await user.click(getAllRole('button', 'Delete')[1]);
            expect(onDeleteItem).toHaveBeenCalledWith(users[1]);
            expect(onEditItem).not.toHaveBeenCalled();
        });

        it('calls onEditItem with the correct row for each click', async () => {
            const { onEditItem } = setup();
            const user = userEvent.setup();
            const editButtons = getAllRole('button', 'Edit');
            await user.click(editButtons[0]);
            await user.click(editButtons[1]);
            expect(onEditItem).toHaveBeenCalledWith(users[0]);
            expect(onEditItem).toHaveBeenCalledWith(users[1]);
        });
    });

    describe('modal slots', () => {
        it('renders the createModal node below the table', () => {
            setup({ createModal: <div data-testid="create-modal">create</div> });
            expect(getTestId('create-modal')).toBeInTheDocument();
        });

        it('renders the editModal node below the table', () => {
            setup({ editModal: <div data-testid="edit-modal">edit</div> });
            expect(getTestId('edit-modal')).toBeInTheDocument();
        });

        it('renders the deleteModal node below the table', () => {
            setup({ deleteModal: <div data-testid="delete-modal">delete</div> });
            expect(getTestId('delete-modal')).toBeInTheDocument();
        });

        it('renders all three modal slots together', () => {
            setup({
                createModal: <div data-testid="create-modal">create</div>,
                editModal: <div data-testid="edit-modal">edit</div>,
                deleteModal: <div data-testid="delete-modal">delete</div>,
            });
            expect(getTestId('create-modal')).toBeInTheDocument();
            expect(getTestId('edit-modal')).toBeInTheDocument();
            expect(getTestId('delete-modal')).toBeInTheDocument();
        });
    });

    describe('BaseTable passthrough', () => {
        it('forwards isLoading and shows the loading state', () => {
            setup({ isLoading: true });
            expect(getRole('status')).toBeInTheDocument();
            expect(queryRole('button', 'Edit')).not.toBeInTheDocument();
        });

        it('forwards error and shows the error alert', () => {
            setup({ error: 'Failed to load users' });
            expect(getText('Failed to load users')).toBeInTheDocument();
        });

        it('forwards onCreateClick and shows the create button', () => {
            const onCreateClick = vi.fn();
            setup({ onCreateClick, headerTitle: 'Users' });
            expect(getRole('button', 'Create users')).toBeInTheDocument();
        });

        it('hides the create button when onCreateClick is absent', () => {
            setup({ headerTitle: 'Users' });
            expect(queryRole('button', /create/i)).not.toBeInTheDocument();
        });

        it('forwards pagination and renders the pagination controls', () => {
            setup({ pagination: { page: 1, totalPages: 3 } });
            expect(getRole('navigation', /pagination/i)).toBeInTheDocument();
        });
    });
});
