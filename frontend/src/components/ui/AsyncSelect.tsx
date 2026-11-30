import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";

export interface AsyncOption<T = unknown> {
  value: number;
  label: string;
  sublabel?: string;
  raw?: T;
}

interface AsyncSelectProps<T> {
  label?: string;
  placeholder?: string;
  value: number | null;
  selectedLabel?: string;
  fetcher: (query: string) => Promise<AsyncOption<T>[]>;
  onChange: (option: AsyncOption<T> | null) => void;
  disabled?: boolean;
  required?: boolean;
}

export function AsyncSelect<T>({
  label,
  placeholder = "Search...",
  value,
  selectedLabel,
  fetcher,
  onChange,
  disabled = false,
  required = false,
}: AsyncSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<AsyncOption<T>[]>([]);
  const [loading, setLoading] = useState(false);
  const [pickedLabel, setPickedLabel] = useState(selectedLabel || "");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedLabel) setPickedLabel(selectedLabel);
  }, [selectedLabel]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetcher(query);
        if (active) setOptions(res);
      } catch {
        if (active) setOptions([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 220);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, query, fetcher]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      {label && (
        <label className="mb-1 block text-xs font-medium text-slate-700">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div
        onClick={() => !disabled && setOpen((o) => !o)}
        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
          disabled
            ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
            : "cursor-pointer border-slate-300 bg-white hover:border-slate-400"
        }`}
      >
        <span className={value ? "truncate text-slate-900" : "truncate text-slate-400"}>
          {value ? pickedLabel || `#${value}` : placeholder}
        </span>
        <div className="flex items-center gap-1">
          {value && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPickedLabel("");
                onChange(null);
              }}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown className="h-4 w-4 text-slate-400" />
        </div>
      </div>

      {open && !disabled && (
        <div className="absolute z-40 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to filter..."
              className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {loading ? (
              <div className="px-3 py-3 text-center text-xs text-slate-400">Searching...</div>
            ) : options.length === 0 ? (
              <div className="px-3 py-3 text-center text-xs text-slate-400">No matches</div>
            ) : (
              options.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setPickedLabel(opt.label);
                    onChange(opt);
                    setOpen(false);
                  }}
                  className={`flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-indigo-50 ${
                    opt.value === value ? "bg-indigo-50/70 font-medium text-indigo-700" : "text-slate-700"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {opt.sublabel && <span className="truncate text-xs text-slate-400">{opt.sublabel}</span>}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
