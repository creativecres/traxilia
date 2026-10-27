import React, { useState, useEffect, useRef } from 'react';

export interface PrecisionTextInputProps {
  id?: string;
  label?: string;
  value: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  onApply: (value: string) => void;
  onCancel?: () => void;
}

/**
 * PrecisionTextInput - Professional string / hex input component.
 *
 * Implements:
 * - Enter  → Commits edited text and triggers adapter mutation
 * - Escape → Reverts draft to current external state
 * - Isolation: Stops key propagation to prevent canvas shortcut collisions
 */
export const PrecisionTextInput: React.FC<PrecisionTextInputProps> = ({
  id,
  label,
  value,
  placeholder,
  disabled = false,
  className = '',
  onApply,
  onCancel,
}) => {
  const [draft, setDraft] = useState<string>(value || '');
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const isCancellingRef = useRef<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isFocused) {
      setDraft(value || '');
      if (inputRef.current) inputRef.current.value = value || '';
    }
  }, [value, isFocused]);

  const commitValue = () => {
    if (draft !== value) {
      onApply(draft);
    }
  };

  const cancelEdit = () => {
    isCancellingRef.current = true;
    setDraft(value || '');
    if (inputRef.current) {
      inputRef.current.value = value || '';
    }
    onCancel?.();
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();

    if (e.key === 'Enter') {
      e.preventDefault();
      commitValue();
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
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

  return (
    <div
      className={`flex items-center gap-2 bg-[var(--color-bg-card)] border rounded-lg px-2.5 py-1.5 transition-all ${
        isFocused
          ? 'border-cyan-400 bg-[var(--color-bg-card-hover)] ring-1 ring-cyan-400/40'
          : 'border-[var(--color-border-main)] hover:border-[var(--color-accent-cyan)]'
      } ${disabled ? 'opacity-40 pointer-events-none' : ''} ${className}`}
    >
      {label && (
        <span className="text-[10px] font-mono text-[var(--color-text-secondary)] font-bold uppercase select-none shrink-0">
          {label}
        </span>
      )}
      <input
        ref={inputRef}
        id={id}
        type="text"
        disabled={disabled}
        placeholder={placeholder}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="w-full bg-transparent text-xs text-[var(--color-text-primary)] font-mono focus:outline-none placeholder-[var(--color-text-muted)]"
      />
    </div>
  );
};
