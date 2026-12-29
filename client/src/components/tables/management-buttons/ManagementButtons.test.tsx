import { render, screen } from '@testing-library/react';
import ManagementButtons from './ManagementButtons';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { type ComponentProps } from 'react';

type Props = Partial<ComponentProps<typeof ManagementButtons>>;

const setup = (props: Props = {}) => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const utils = render(<ManagementButtons onEdit={onEdit} onDelete={onDelete} {...props} />);
    return { onEdit, onDelete, ...utils };
};

const getEdit = () => screen.getByRole('button', { name: 'Edit' });
const getDelete = () => screen.getByRole('button', { name: 'Delete' });

describe('ManagementButtons', () => {
    describe('rendering', () => {
        it('renders both Edit and Delete buttons by default', () => {
            setup();
            expect(getEdit()).toBeInTheDocument();
            expect(getDelete()).toBeInTheDocument();
        });

        it('renders only Edit when showDelete is false', () => {
            setup({ showDelete: false });
            expect(getEdit()).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
        });

        it('renders only Delete when showEdit is false', () => {
            setup({ showEdit: false });
            expect(getDelete()).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
        });

        it('renders nothing when both showEdit and showDelete are false', () => {
            const { container } = setup({ showEdit: false, showDelete: false });
            expect(container).toBeEmptyDOMElement();
        });
    });

    describe('variants', () => {
        it('applies the outline variant to Edit', () => {
            setup();
            const edit = getEdit();
            expect(edit).toHaveClass('border');
            expect(edit).toHaveClass('bg-background');
        });

        it('applies the destructive variant to Delete', () => {
            setup();
            const del = getDelete();
            expect(del.className).toMatch(/destructive/);
        });
    });

    describe('size', () => {
        it('defaults size to sm (h-8 on both buttons)', () => {
            setup();
            for (const btn of screen.getAllByRole('button')) {
                expect(btn).toHaveClass('h-8');
            }
        });

        it('applies size="lg" to both buttons (h-10)', () => {
            setup({ size: 'lg' });
            for (const btn of screen.getAllByRole('button')) {
                expect(btn).toHaveClass('h-10');
            }
        });

        it('applies size="default" to both buttons (h-9)', () => {
            setup({ size: 'default' });
            for (const btn of screen.getAllByRole('button')) {
                expect(btn).toHaveClass('h-9');
            }
        });
    });

    describe('interactions', () => {
        it('calls onEdit when Edit is clicked', async () => {
            const { onEdit, onDelete } = setup();
            const user = userEvent.setup();
            await user.click(getEdit());
            expect(onEdit).toHaveBeenCalledTimes(1);
            expect(onDelete).not.toHaveBeenCalled();
        });

        it('calls onDelete when Delete is clicked', async () => {
            const { onEdit, onDelete } = setup();
            const user = userEvent.setup();
            await user.click(getDelete());
            expect(onDelete).toHaveBeenCalledTimes(1);
            expect(onEdit).not.toHaveBeenCalled();
        });

        it('Edit click is a no-op for onDelete and vice versa', async () => {
            const { onEdit, onDelete } = setup();
            const user = userEvent.setup();
            await user.click(getEdit());
            await user.click(getDelete());
            expect(onEdit).toHaveBeenCalledTimes(1);
            expect(onDelete).toHaveBeenCalledTimes(1);
        });
    });
});
