import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui';
import { useId } from 'react';

// Radix SelectItem rejects an empty-string value, so "no filter" needs a sentinel internally.
// The public contract keeps `''` as the "all" value -
// we translate at the component boundary so callers never see the sentinel.
const ALL_VALUE = '__all__';

interface SelectFilterOption {
    value: string;
    label: string;
}

interface SelectFilterProps {
    value: string;
    onChange: (value: string) => void;
    label: string;
    options: SelectFilterOption[];
    disabled?: boolean;
    showAllOption?: boolean;
    allOptionLabel?: string;
}

/**
 * Controlled dropdown filter for table pages.
 *
 * <p>Emits {@code ''} via {@code onChange} when the "All" option is selected,
 * so a parent filters object can treat every filter uniformly as {@code string}.
 *
 * <p>When {@code showAllOption} is {@code false}, pass a real value — an empty
 * {@code value} with no "All" option renders an empty trigger with no selection.
 * That combination is treated as a caller mistake, not coerced.
 */
export default function SelectFilter({
    value,
    onChange,
    label,
    options,
    disabled = false,
    showAllOption = true,
    allOptionLabel = 'All',
}: SelectFilterProps) {
    const generateId = useId();
    const triggerId = `select-filter-${generateId}`;

    const selectValue = value === '' ? (showAllOption ? ALL_VALUE : undefined) : value;

    const handleValueChange = (next: string) => {
        onChange(next === ALL_VALUE ? '' : next);
    };

    return (
        <div className="flex w-full flex-col gap-1 5">
            <Label htmlFor={triggerId}>{label}</Label>
            <Select value={selectValue} onValueChange={handleValueChange} disabled={disabled}>
                <SelectTrigger id={triggerId} className="w-full">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {showAllOption && <SelectItem value={ALL_VALUE}>{allOptionLabel}</SelectItem>}
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}
