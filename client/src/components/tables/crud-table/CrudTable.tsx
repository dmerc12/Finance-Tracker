import ManagementButtons from '../management-buttons';
import { useMemo, type ReactNode } from 'react';
import BaseTable, {
    type BaseTablePagination,
    type FilterConfig,
    type TableColumn,
} from '../base-table';

export interface CrudTableProps<T> {
    // BaseTable props
    data: T[];
    columns: TableColumn<T>[];
    isLoading: boolean;
    error: string | null;
    onRetry?: () => void;
    pagination: BaseTablePagination;
    totalCount: number;
    headerTitle?: string;
    itemName?: string;
    onCreateClick?: () => void;
    createButtonText?: string;
    emptyMessage?: string;
    filtersConfig?: FilterConfig[];
    filters?: Record<string, string>;
    updateFilter?: (key: string, value: string) => void;
    // CRUD-specific
    canEdit: boolean | ((item: T) => boolean);
    canDelete: boolean | ((item: T) => boolean);
    onEditItem: (item: T) => void;
    onDeleteItem: (item: T) => void;
    createModal: ReactNode;
    editModal: ReactNode;
    deleteModal: ReactNode;
    actionColumnHeader?: string;
    managementButtonsSize?: 'sm' | 'default' | 'lg';
}

/**
 * Extends {@link BaseTable} with a per-row Actions column wired to {@link ManagementButtons},
 * plus three modal slots (create / edit / delete) that render below the table.
 *
 * <p>The page owns modal state and passes the rendered dialogs as ReactNode slots -
 * CrudTable stays a pure composition with no internal state,
 * so it's trivially testable and the same modal is not re-mounted on every table render.
 *
 * <p>{@code canEdit} / {@code canDelete} accept a boolean (blanket rule)
 * or a predicate (per-row check - e.g. "can't edit yourself").
 * The predicate is evaluated per item inside the render function;
 * the actions column itself is only appended when at least one of the two is truthy.
 */
export default function CrudTable<T>({
    columns,
    canEdit,
    canDelete,
    onEditItem,
    onDeleteItem,
    createModal,
    editModal,
    deleteModal,
    actionColumnHeader = 'Actions',
    managementButtonsSize = 'sm',
    ...baseTableProps
}: CrudTableProps<T>) {
    const tableColumns = useMemo<TableColumn<T>[]>(() => {
        const hasEdit = Boolean(canEdit);
        const hasDelete = Boolean(canDelete);
        if (!hasEdit && !hasDelete) return columns;

        const actionsColumn: TableColumn<T> = {
            key: 'actions',
            header: actionColumnHeader,
            render: (item) => {
                const itemCanEdit = typeof canEdit === 'function' ? canEdit(item) : canEdit;
                const itemCanDelete = typeof canDelete === 'function' ? canDelete(item) : canDelete;
                return (
                    <ManagementButtons
                        onEdit={() => onEditItem(item)}
                        onDelete={() => onDeleteItem(item)}
                        size={managementButtonsSize}
                        showEdit={itemCanEdit}
                        showDelete={itemCanDelete}
                    />
                );
            },
        };
        return [...columns, actionsColumn];
    }, [
        columns,
        canEdit,
        canDelete,
        onEditItem,
        onDeleteItem,
        actionColumnHeader,
        managementButtonsSize,
    ]);

    return (
        <>
            <BaseTable {...baseTableProps} columns={tableColumns} />
            {createModal}
            {editModal}
            {deleteModal}
        </>
    );
}
