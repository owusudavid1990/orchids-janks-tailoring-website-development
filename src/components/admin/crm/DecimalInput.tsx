"use client";

import { useEffect, useState } from "react";
import { decimalFieldValue, isDecimalDraft, parseDecimal } from "@/lib/crm/decimal";
import { inputClass } from "@/components/admin/crm/pieces";

interface DecimalInputProps {
  value: number | null | undefined;
  onValue: (value: number | null) => void;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  "aria-label"?: string;
}

/**
 * Text field that keeps a trailing decimal point while typing.
 * The stored number updates as soon as the draft is a finished figure.
 */
export function DecimalInput({
  value,
  onValue,
  className = inputClass,
  placeholder,
  disabled,
  "aria-label": ariaLabel,
}: DecimalInputProps) {
  const [draft, setDraft] = useState(decimalFieldValue(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (focused) return;
    const current = parseDecimal(draft, true);
    if (draft.trim() !== "" && current === (value ?? null)) return;
    setDraft(decimalFieldValue(value));
  }, [value, focused, draft]);

  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      disabled={disabled}
      aria-label={ariaLabel}
      placeholder={placeholder}
      className={className}
      value={draft}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        const parsed = parseDecimal(draft, true);
        onValue(parsed);
        setDraft(parsed != null && draft.trim() !== "" ? draft.replace(",", ".") : decimalFieldValue(parsed));
      }}
      onChange={(event) => {
        const next = event.target.value.replace(",", ".");
        if (!isDecimalDraft(next)) return;
        setDraft(next);
        if (next === "" || next === "." || next === "-" || next === "-.") {
          onValue(null);
          return;
        }
        if (next.endsWith(".")) {
          const whole = parseDecimal(next.slice(0, -1));
          if (whole != null) onValue(whole);
          return;
        }
        const parsed = parseDecimal(next);
        if (parsed != null) onValue(parsed);
      }}
    />
  );
}
