import { useState, useEffect } from 'react';

const inputCache = new Map<string, string>();

interface UseDebouncedInputProps {
    value: string;
    onChange: (value: string) => void;
    debounceDelay?: number;
    instanceId?: string;
}

export function useDebouncedInput({
    value,
    onChange,
    debounceDelay = 500,
    instanceId,
}: UseDebouncedInputProps) {
    const [stableId] = useState(() => instanceId ?? crypto.randomUUID());
    const [localValue, setLocalValue] = useState(() => {
        const cached = inputCache.get(stableId);
        return cached !== undefined ? cached : value;
    });

    // Follow external changes to `value` (e.g. a "clear filters" button)
    const [prevValue, setPrevValue] = useState(value);
    if (value !== prevValue) {
        setPrevValue(value);
        setLocalValue(value);
    }

    useEffect(() => {
        const timer = setTimeout(() => {
            if (localValue !== value) onChange(localValue);
            inputCache.set(stableId, localValue);
        }, debounceDelay);
        return () => clearTimeout(timer);
    }, [localValue, value, onChange, debounceDelay, stableId]);

    return { localValue, setLocalValue };
}
