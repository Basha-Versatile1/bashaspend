"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
};

/**
 * A custom dropdown with large, readable rows — replaces the native <select>
 * whose option list renders too small on mobile.
 */
export default function BigSelect({
  id,
  value,
  onChange,
  options,
  placeholder = "— Select —",
}: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function pick(opt: string) {
    onChange(opt);
    setOpen(false);
  }

  return (
    <div className="bigselect" ref={ref}>
      <button
        type="button"
        id={id}
        className="bigselect-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={value ? "" : "bigselect-placeholder"}>
          {value || placeholder}
        </span>
        <span className="bigselect-caret">▾</span>
      </button>

      {open && (
        <ul className="bigselect-list" role="listbox">
          {options.map((opt) => (
            <li
              key={opt}
              role="option"
              aria-selected={opt === value}
              className={`bigselect-option ${opt === value ? "selected" : ""}`}
              onClick={() => pick(opt)}
            >
              {opt}
              {opt === value && <span className="bigselect-check">✓</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
