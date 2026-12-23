'use client';

import { FieldError, fieldProps } from '@/components/shared/field-error';
import { useId } from 'react';
import { Direction, Slider } from 'radix-ui';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

export function ResourceSelect({
    id,
    options,
    value,
    onChange,
    placeholder,
    error,
    disabled,
}: {
    id: string;
    options: readonly { id: string; name: string }[];
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    error?: string;
    disabled?: boolean;
}) {
    return (
        <>
            <Select dir="rtl" disabled={disabled} value={value} onValueChange={onChange}>
                <SelectTrigger id={id} {...fieldProps(id, error)} className="w-full" title={placeholder}>
                    <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent dir="rtl" position="popper" align="start" sideOffset={4}>
                    {options.map((item) => (
                        <SelectItem value={item.id} key={item.id}>
                            <bdi>{item.name}</bdi>
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <FieldError id={id} message={error} />
        </>
    );
}

export function VoiceRange({
    label,
    value,
    onChange,
    hint,
    error,
    min = 0,
    max = 100,
    step = 1,
}: {
    label: string;
    value: number;
    onChange: (value: number) => void;
    hint?: string;
    error?: string;
    min?: number;
    max?: number;
    step?: number;
}) {
    const id = useId();
    const clampedValue = Math.min(max, Math.max(min, value));

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{label}</span>
                <output dir="ltr" className="tabular-nums">
                    {clampedValue}%
                </output>
            </div>

            <Direction.Provider dir="rtl">
                <Slider.Root
                    dir="rtl"
                    min={min}
                    max={max}
                    step={step}
                    value={[clampedValue]}
                    onValueChange={([next]) => {
                        if (typeof next === 'number') {
                            onChange(next);
                        }
                    }}
                    className="relative flex h-7 w-full touch-none select-none items-center px-2.5"
                >
                    <Slider.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-[#dce2e7]">
                        <Slider.Range className="absolute h-full bg-[#003C32]" />
                    </Slider.Track>
                    <Slider.Thumb
                        id={id}
                        {...fieldProps(id, error)}
                        aria-label={label}
                        aria-valuetext={`${clampedValue}%`}
                        className="block size-5 shrink-0 rounded-full bg-white shadow-md ring-2 ring-[#003C32] transition-shadow focus-visible:outline-none focus-visible:ring-4"
                    />
                </Slider.Root>
            </Direction.Provider>

            <FieldError id={id} message={error} />
            {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        </div>
    );
}
