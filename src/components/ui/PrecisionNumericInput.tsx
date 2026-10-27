import React, { useState, useEffect, useRef } from 'react';

export interface PrecisionNumericInputProps {
  id?: string;
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  onApply: (value: number) => void;
  onCancel?: () => void;
}

/**
 * PrecisionNumericInput - Professional vector-studio numeric input component.
 *
 * Implements the CreativeCR Precision Contract:
 * - Enter  → Commits parsed value and triggers adapter mutation
 * - Escape → Reverts draft to current external state without mutating
 * - Isolation: Stops key propagation so canvas shortcuts (Delete, Ctrl+Z) don't collide
 * - Realtime UI → SVG bidirectional sync: does not clobber draft while user is typing
 */
export const PrecisionNumericInput: React.FC<PrecisionNumericInputProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  placeholder,
  disabled = false,
  className = '',
  onApply,
  onCancel,
}) => {
  const [draft, setDraft] = useState<string>(Number.isFinite(value) ? Math.round(value * 10) / 10 + '' : '0');
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const isCancellingRef = useRef<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync from external canvas state when element is transformed/moved in canvas,
  // but only if the user is not currently editing this specific input
  useEffect(() => {
    if (!isFocused) {
      const formatted = Number.isFinite(value) ? Math.round(value * 10) / 10 + '' : '0';
      setDraft(formatted);
      if (inputRef.current) {
        inputRef.current.value = formatted;
      }
    }
  }, [value, isFocused]);

  const commitValue = () => {
    const parsed = parseFloat(draft);
    if (!Number.isFinite(parsed)) {
      // Revert if invalid NaN
      const formatted = Number.isFinite(value) ? Math.round(value * 10) / 10 + '' : '0';
      setDraft(formatted);
      if (inputRef.current) inputRef.current.value = formatted;
      return;
    }

    let finalVal = parsed;
    if (min !== undefined && finalVal < min) finalVal = min;
    if (max !== undefined && finalVal > max) finalVal = max;

    // Apply only if changed or rounded
    if (finalVal !== value) {
      onApply(finalVal);
    }
    const formatted = Math.round(finalVal * 10) / 10 + '';
    setDraft(formatted);
    if (inputRef.current) inputRef.current.value = formatted;
  };

  const cancelEdit = () => {
    isCancellingRef.current = true;
    const formatted = Number.isFinite(value) ? Math.round(value * 10) / 10 + '' : '0';
    setDraft(formatted);
    if (inputRef.current) {
      inputRef.current.value = formatted;
    }
    onCancel?.();
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Crucial: Stop propagation so document/canvas KeyboardController doesn't intercept
    e.stopPropagation();

    if (e.key === 'Enter') {
      e.preventDefault();
      commitValue();
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const current = parseFloat(draft) || 0;
      const stepVal = e.shiftKey ? step * 10 : step;
      const next = current + stepVal;
      setDraft(Math.round(next * 10) / 10 + '');
      onApply(next);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const current = parseFloat(draft) || 0;
      const stepVal = e.shiftKey ? step * 10 : step;
      const next = current - stepVal;
      setDraft(Math.round(next * 10) / 10 + '');
      onApply(next);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (isCancellingRef.current) {
      isCancellingRef.current = false;
      return;
    }
    commitValue();
  };

  const handleFocus = () => {
    setIsFocused(true);
    // Auto-select text on focus for fast replacement
    setTimeout(() => inputRef.current?.select(), 20);
  };

  return (
    <div
      className={`flex items-center gap-2 bg-[var(--color-bg-card)] border rounded-lg px-2.5 py-1.5 transition-all ${
        isFocused
          ? 'border-cyan-400 bg-[var(--color-bg-card-hover)] ring-1 ring-cyan-400/40'
          : 'border-[var(--color-border-main)] hover:border-[var(--color-accent-cyan)]'
      } ${disabled ? 'opacity-40 pointer-events-none' : ''} ${className}`}
    >
      <span className="text-[10px] font-mono text-[var(--color-text-secondary)] font-bold uppercase select-none w-3 shrink-0 text-center">
        {label}
      </span>
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="decimal"
        disabled={disabled}
        placeholder={placeholder}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="w-full bg-transparent text-xs text-[var(--color-text-primary)] font-mono focus:outline-none placeholder-[var(--color-text-muted)]"
      />
      {unit && (
        <span className="text-[9px] font-mono text-[var(--color-text-muted)] select-none shrink-0">
          {unit}
        </span>
      )}
    </div>
  );
};
