import { useDebouncedInput } from '../../../hooks';
import { Input, Label } from '../../ui';
import { useId } from 'react';

interface NumberFilterProps {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    placeholder?: string;
    disabled?: boolean;
    min?: number;
    max?: number;
    step?: number;
    debounceDelay?: number;
    instanceId?: string;
}

/**
 * Controlled numeric filter for table pages.
 *
 * The HTML5 {@code min}/{@code max}/{@code step} attributes forwarded to the native input
 * (browser-level validation on form submit only - they don't block typing),
 * so a caller whose backend validates ranges gets matching client affordances for free.
 *
 * <p>Typing non-numeric characters is filtered by the browser's number-input handling -
 * {@code e.target.value} is always a valid number string or empty,
 * so {@code onChange} never receives garbage.
 */
export default function NumberFilter({
    value,
    onChange,
    label = 'Value',
    placeholder = '0',
    disabled = false,
    min,
    max,
    step = 1,
    debounceDelay = 500,
    instanceId,
}: NumberFilterProps) {
    const generatedId = useId();
    const inputId = instanceId || generatedId;
    const { localValue, setLocalValue } = useDebouncedInput({
        value,
        onChange,
        debounceDelay,
        instanceId: inputId,
    });

    return (
        <div className="flex w-full flex-col gap-1 5">
            <Label htmlFor={inputId}>{label}</Label>
            <Input
                id={inputId}
                type="number"
                name={inputId}
                placeholder={placeholder}
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                disabled={disabled}
                min={min}
                max={max}
                step={step}
                autoCorrect="off"
            />
        </div>
    );
}
