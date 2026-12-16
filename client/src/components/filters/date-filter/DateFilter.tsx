import { Button, Calendar, Label, Popover, PopoverContent, PopoverTrigger } from '../../ui';
import { format, parseISO, isValid } from 'date-fns';
import { CalendarIcon, X } from 'lucide-react';
import { useId, useState } from 'react';

interface DateFilterProps {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    placeholder?: string;
    disabled?: boolean;
}

/**
 * Controlled single-date filter for table pages.
 *
 * <p>Emits {@code 'yyyy-MM-dd'} on selection and {@code ''} when cleared.
 * The clear button is a sibling of the popover trigger, not a descendant -
 * nesting an interactive control inside a {@code <button>}
 * is invalid HTML and causes the clear's aria-label to leak into the trigger's accessible name,
 * making "Clear date" match the trigger as well.
 *
 * <p>Re-clicking the selected day in the calendar also clears
 * (react-day-picker single mode deselects on re-click),
 * so {@code onChange('')} has two entry points:
 * the clear button and the day-button toggle.
 */
export default function DateFilter({
    value,
    onChange,
    label = 'Date',
    placeholder = 'Select a date',
    disabled = false,
}: DateFilterProps) {
    const [open, setOpen] = useState(false);
    const generatedId = useId();
    const triggerId = `date-filter-${generatedId}`;
    const parsed = value && isValid(parseISO(value)) ? parseISO(value) : undefined;

    const handleSelect = (day: Date | undefined) => {
        onChange(day ? format(day, 'yyyy-MM-dd') : '');
        setOpen(false);
    };

    return (
        <div className="flex w-full flex-col gap-1.5">
            <Label htmlFor={triggerId}>{label}</Label>
            <div className="flex w-full items-center gap-1">
                <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            id={triggerId}
                            type="button"
                            variant="outline"
                            className="w-full justify-start text-left font-normal"
                            disabled={disabled}
                        >
                            <CalendarIcon className="mr-2 size-4" />
                            {parsed ? (
                                format(parsed, 'MMM dd, yyyy')
                            ) : (
                                <span className="text-muted-foreground">{placeholder}</span>
                            )}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                            mode="single"
                            selected={parsed}
                            onSelect={handleSelect}
                            defaultMonth={parsed}
                        />
                    </PopoverContent>
                </Popover>
                {parsed && (
                    <Button
                        role="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Clear ${label.toLowerCase()}`}
                        onClick={() => onChange('')}
                        disabled={disabled}
                    >
                        <X className="size-4" />
                    </Button>
                )}
            </div>
        </div>
    );
}
