'use client';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Slider } from 'radix-ui';

export function ResourceSelect({
    id,
    options,
    value,
    onChange,
    placeholder,
    disabled,
}: {
    id: string;
    options: readonly { id: string; name: string }[];
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    disabled?: boolean;
}) {
    return (
        <Select dir="rtl" disabled={disabled} value={value} onValueChange={onChange}>
            <SelectTrigger id={id} className="w-full" title={placeholder}>
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent position="popper" align="start" sideOffset={4}>
                {options.map((item) => (
                    <SelectItem value={item.id} key={item.id}>
                        <bdi>{item.name}</bdi>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
export function VoiceRange({
    label,
    value,
    onChange,
    hint,
}: {
    label: string;
    value: number;
    onChange: (value: number) => void;
    hint?: string;
}) {
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <span className="font-medium">{label}</span>
                <output dir="ltr">{value}%</output>
            </div>
            <Slider.Root
                dir="rtl"
                className="flex h-7 w-full touch-none items-center"
                value={[value]}
                onValueChange={([v]) => onChange(v)}
            >
                <Slider.Track className="relative h-2 grow overflow-hidden rounded-full bg-[#dce2e7]">
                    <Slider.Range className="absolute h-full bg-[#003C32]" />
                </Slider.Track>
                <Slider.Thumb
                    aria-label={label}
                    aria-valuetext={value + '%'}
                    className="block size-5 rounded-full bg-white shadow-md ring-2 ring-[#003C32] focus-visible:ring-4"
                />
            </Slider.Root>
            {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        </div>
    );
}
