import type { MouseEvent, ReactNode } from 'react';
import { DateFilter, NumberFilter, SelectFilter, TextFilter } from '../../filters';
import {
    Alert,
    AlertDescription,
    AlertTitle,
    Button,
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '../../ui';

export interface TableColumn<T> {
    key: string;
    header: string;
    render: (item: T) => ReactNode;
    className?: string;
}

/**
 * Describes one filter to render in the BaseTable filter bar.
 * Mirrors the union of props the four filter components accept -
 * {@code key} maps to the query param name the caller sends to the backend,
 * the type discriminators pick the component, everything else is passed through.
 */
export interface FilterConfig {
    key: string;
    type: 'text' | 'select' | 'date' | 'number';
    label: string;
    placeholder?: string;
    options?: Array<{ value: string; label: string }>;
    showHelpText?: boolean;
    helpText?: string;
    min?: number;
    max?: number;
    step?: number;
}

export interface BaseTablePagination {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
}

export interface BaseTableProps<T> {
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
}

const MAX_VISIBLE_PAGES = 7;

/**
 * Slim data table primitive for the shared table infrastructure.
 *
 * <p>Owns the three states of a data view needs -
 * loading, error (with retry), and empty - plus paginated row rendering.
 * Loading uses a CSS spinner with a screen-reader-only "Loading..." label
 * inside a {@code role="status"} live region (announces to assistive tech).
 * Includes a retry button only when {@code onRetry} is provided.
 *
 * <p>Pagination is smart-ellipsis: when {@code totalPages > 7},
 * shows up to seven contiguous pages around the active page plus the first and last page
 * with ellipses where the range doesn't meet them.
 *
 * <p>Pagination links use {@code href="#"}+{@code preventDefault} so they're focusable
 * and have {@code role="link"} (an anchor without href isn't focusable and has no implicit role).
 * The {@code aria-disabled} plus {@code pointer-events-none opacity-50} combo
 * disables prev on the first page and next on the last.
 */
export default function BaseTable<T>({
    data,
    columns,
    isLoading,
    error,
    onRetry,
    pagination,
    totalCount,
    headerTitle,
    itemName = 'items',
    onCreateClick,
    createButtonText,
    emptyMessage,
    filtersConfig,
    filters,
    updateFilter,
}: BaseTableProps<T>) {
    if (isLoading) {
        return (
            <div role="status" className="flex min-h-50 flex-col items-center justify-center gap-2">
                <div
                    className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent"
                    aria-hidden="true"
                />
                <span className="sr-only">Loading...</span>
            </div>
        );
    }

    if (error) {
        return (
            <Alert variant="destructive">
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>
                    {error}
                    {onRetry && (
                        <div className="mt-2">
                            <Button variant="outline" size="sm" onClick={onRetry}>
                                Retry
                            </Button>
                        </div>
                    )}
                </AlertDescription>
            </Alert>
        );
    }

    const { page, totalPages, onPageChange } = pagination;
    const showCreateButton = !!onCreateClick;
    const showHeaderRow = !!headerTitle || showCreateButton;
    const resolvedCreateText = createButtonText ?? `Create ${itemName}`;
    const hasFilters = !!filtersConfig && filtersConfig.length > 0;
    const resolvedEmptyMessage =
        emptyMessage ??
        (hasFilters ? `No ${itemName} found matching the current filters` : `No ${itemName} found`);

    return (
        <div className="w-full space-y-3">
            {showHeaderRow && (
                <div className="flex items-center justify-between">
                    {headerTitle ? (
                        <h2 className="text-xl font-semibold">{headerTitle}</h2>
                    ) : (
                        <span />
                    )}
                    {showCreateButton && (
                        <Button onClick={onCreateClick}>{resolvedCreateText}</Button>
                    )}
                </div>
            )}
            {hasFilters && updateFilter && (
                <div className="flex flex-wrap items-end gap-4">
                    {filtersConfig.map((filter) => {
                        const common = {
                            value: filters?.[filter.key] ?? '',
                            onChange: (value: string) => updateFilter(filter.key, value),
                            label: filter.label,
                            disabled: isLoading,
                        };
                        switch (filter.type) {
                            case 'text':
                                return (
                                    <div key={filter.key} className="flex-1 min-w-50">
                                        <TextFilter
                                            {...common}
                                            instanceId={`filter-${filter.key}`}
                                            placeholder={filter.placeholder}
                                            showHelpText={filter.showHelpText}
                                            helpText={filter.helpText}
                                        />
                                    </div>
                                );
                            case 'select':
                                return (
                                    <div key={filter.key} className="flex-1 min-w-40">
                                        <SelectFilter {...common} options={filter.options ?? []} />
                                    </div>
                                );
                            case 'date':
                                return (
                                    <div key={filter.key} className="flex-1 min-w-45">
                                        <DateFilter {...common} placeholder={filter.placeholder} />
                                    </div>
                                );
                            case 'number':
                                return (
                                    <div key={filter.key} className="flex-1 min-w-35">
                                        <NumberFilter
                                            {...common}
                                            instanceId={`filter-${filter.key}`}
                                            placeholder={filter.placeholder}
                                            min={filter.min}
                                            max={filter.max}
                                            step={filter.step}
                                        />
                                    </div>
                                );
                            default:
                                return null;
                        }
                    })}
                </div>
            )}
            <p className="text-sm text-muted-foreground">
                Showing {data.length} of {totalCount} {itemName}
            </p>
            <Table>
                <TableHeader>
                    <TableRow>
                        {columns.map((column) => (
                            <TableHead key={column.key} className={column.className}>
                                {column.header}
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {data.length === 0 ? (
                        <TableRow>
                            <TableCell
                                colSpan={columns.length}
                                className="h-24 text-center text-muted-foreground"
                            >
                                {resolvedEmptyMessage}
                            </TableCell>
                        </TableRow>
                    ) : (
                        data.map((item, index) => (
                            <TableRow key={index}>
                                {columns.map((column) => (
                                    <TableCell key={column.key} className={column.className}>
                                        {column.render(item)}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
            {totalPages > 1 && (
                <Pagination>
                    <PaginationContent>
                        <PaginationItem>
                            <PaginationPrevious
                                href="#"
                                onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                                    e.preventDefault();
                                    if (page > 1) onPageChange(page - 1);
                                }}
                                aria-disabled={page === 1}
                                className={
                                    page === 1 ? 'pointer-events-none opacity-50' : undefined
                                }
                            />
                        </PaginationItem>
                        {renderPageItems(page, totalPages, onPageChange)}
                        <PaginationItem>
                            <PaginationNext
                                href="#"
                                onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                                    e.preventDefault();
                                    if (page < totalPages) onPageChange(page + 1);
                                }}
                                aria-disabled={page === totalPages}
                                className={
                                    page === totalPages
                                        ? 'pointer-events-none opacity-50'
                                        : undefined
                                }
                            />
                        </PaginationItem>
                    </PaginationContent>
                </Pagination>
            )}
        </div>
    );
}

function renderPageItems(
    page: number,
    totalPages: number,
    onPageChange: (page: number) => void
): ReactNode[] {
    const items: ReactNode[] = [];
    let startPage = 1;
    let endPage = totalPages;

    if (totalPages > MAX_VISIBLE_PAGES) {
        const half = Math.floor(MAX_VISIBLE_PAGES / 2);
        startPage = Math.max(1, page - half);
        endPage = Math.min(totalPages, page + half);
        if (page - half < 1) endPage = MAX_VISIBLE_PAGES;
        if (page + half > totalPages) startPage = totalPages - MAX_VISIBLE_PAGES + 1;
    }

    const makePageLink = (targetPage: number) => (
        <PaginationItem key={targetPage}>
            <PaginationLink
                href="#"
                isActive={page === targetPage}
                onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                    e.preventDefault();
                    onPageChange(targetPage);
                }}
            >
                {targetPage}
            </PaginationLink>
        </PaginationItem>
    );

    if (startPage > 1) {
        items.push(makePageLink(1));
        if (startPage > 2) {
            items.push(
                <PaginationItem key="start-ellipsis">
                    <PaginationEllipsis />
                </PaginationItem>
            );
        }
    }

    for (let n = startPage; n <= endPage; n++) {
        items.push(makePageLink(n));
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            items.push(
                <PaginationItem key="end-ellipsis">
                    <PaginationEllipsis />
                </PaginationItem>
            );
        }
        items.push(makePageLink(totalPages));
    }
    return items;
}
