import { Button } from '../../ui';

interface ManagementButtonsProps {
    onEdit: () => void;
    onDelete: () => void;
    size?: 'sm' | 'default' | 'lg';
    showEdit?: boolean;
    showDelete?: boolean;
}

export default function ManagementButtons({
    onEdit,
    onDelete,
    size = 'sm',
    showEdit = true,
    showDelete = true,
}: ManagementButtonsProps) {
    if (!showEdit && !showDelete) return null;
    return (
        <div className="flex justify-center gap-2">
            {showEdit && (
                <Button variant="outline" size={size} onClick={onEdit}>
                    Edit
                </Button>
            )}
            {showDelete && (
                <Button variant="destructive" size={size} onClick={onDelete}>
                    Delete
                </Button>
            )}
        </div>
    );
}
