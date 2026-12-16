import { useState, useEffect, useRef } from 'react';
import { DayPicker } from 'react-day-picker';
import type { DateRange } from 'react-day-picker';
import 'react-day-picker/dist/style.css';
import { formatDate } from "../../utils/TripDateUtils.ts";

interface DatePickerProps {
    selected: DateRange | undefined;
    onSelect: (date: DateRange | undefined) => void;
    variant?: 'default' | 'popup';
    fieldSize: number;
    numMonths?: number;
    customStyling?: string;
    below?: boolean;
}

export default function DatePicker({ selected, onSelect, variant = 'default', fieldSize, numMonths = 2, customStyling = '', below = false}: DatePickerProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const styling = 
        customStyling.trim() 
            ? customStyling
            : 'date-picker-field';

    const inputValue =
        selected?.from && selected?.to
            ? `${formatDate(selected.from)} ➜ ${formatDate(selected.to)}`
            : selected?.from
                ? `${formatDate(selected.from)}-...}`
                : '';
    
    const positioning = 
        below
            ? "absolute top-10 z-1001"
            : "absolute left-65 z-1001";

    function clearDates() {
        onSelect(undefined);
    }

    const containerClass = variant === 'popup' ? 'date-picker-input-popup' : 'date-picker-input';

    return (
        <div ref={ref} className={containerClass}>
            <input
                readOnly
                placeholder="When?"
                value={inputValue}
                onClick={() => setOpen((prev) => !prev)}
                className={styling}
                size={fieldSize}
            />

            {open && (
                <div className={`${positioning} mt-1 w-max rounded-lg bg-white p-2.5 shadow-[0_4px_12px_rgba(0,0,0,0.15)] max-md:left-0 max-md:w-77`}>
                    <DayPicker
                        mode="range"
                        selected={selected}
                        onSelect={onSelect}
                        numberOfMonths={numMonths}
                        disabled={{ before: new Date() }}
                    />
                    <div style={{display: 'flex', justifyContent: 'space-around'}}>
                        <button className="bg-gray-500" onClick={clearDates}>Clear</button>
                        <button onClick={() => setOpen(false)}>Save</button>
                    </div>
                </div>
            )}
        </div>
    );
}
