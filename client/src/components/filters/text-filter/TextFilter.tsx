import { Button, Label, Input, Tooltip, TooltipTrigger, TooltipContent } from '../../ui';
import { useDebouncedInput } from '../../../hooks';
import { Info } from 'lucide-react';
import { useId } from 'react';

interface TextFilterProps {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    placeholder?: string;
    disabled?: boolean;
    showHelpText?: boolean;
    helpText?: string;
    debounceDelay?: number;
    instanceId?: string;
}

export default function TextFilter({
    value,
    onChange,
    label = 'Search',
    placeholder = 'Search...',
    disabled = false,
    showHelpText = true,
    helpText = 'Partial matches accepted',
    debounceDelay = 500,
    instanceId,
}: TextFilterProps) {
    const generatedId = useId();
    const inputId = instanceId || generatedId;
    const { localValue, setLocalValue } = useDebouncedInput({
        value,
        onChange,
        debounceDelay,
        instanceId: inputId,
    });

    return (
        <div className="flex w-full flex-col gap-1.5">
            <div className="flex items-center gap-1 5">
                <Label htmlFor={inputId}>{label}</Label>
                {showHelpText && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="text-muted-foreground size-5 rounded-full"
                                aria-label={`${label} help`}
                            >
                                <Info className="size-3.5" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top" sideOffset={4}>
                            {helpText}
                        </TooltipContent>
                    </Tooltip>
                )}
            </div>
            <Input
                id={inputId}
                type="text"
                name={inputId}
                placeholder={placeholder}
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                disabled={disabled}
                spellCheck={false}
                autoCorrect="off"
                enterKeyHint="search"
            />
        </div>
    );
}
