"use client";

import { useState, useSyncExternalStore, type RefObject } from "react";
import { flushSync } from "react-dom";
import { Delete, Keyboard, SkipForward } from "lucide-react";

const touchQuery = "(pointer: coarse) and (max-width: 1024px)";
function subscribe(change: () => void) {
  const media = window.matchMedia(touchQuery);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

export function useLatinPad() {
  const touch = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(touchQuery).matches,
    () => false,
  );
  const [choice, setChoice] = useState<boolean>();
  return { enabled: choice ?? touch, setChoice };
}

export function KeyboardControls({
  pad,
  input,
  tones,
  disabled,
  onChange,
  onSkip,
}: {
  pad: ReturnType<typeof useLatinPad>;
  input: RefObject<HTMLInputElement | null>;
  tones: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
  onSkip: () => void;
}) {
  function typeKey(key: string) {
    const field = input.current;
    if (disabled || !field) return;
    const { value, selectionStart, selectionEnd } = field;
    let start = selectionStart ?? value.length;
    const end = selectionEnd ?? start;
    if (!key && start === end) start = Math.max(0, start - 1);
    const next = value.slice(0, start) + key + value.slice(end);
    if (next.length > field.maxLength) return;
    field.focus({ preventScroll: true });
    flushSync(() => onChange(next));
    field.setSelectionRange(start + key.length, start + key.length);
  }
  function switchLayout() {
    // Re-focus within the tap so mobile browsers pick up the new inputMode.
    const field = input.current;
    field?.blur();
    flushSync(() => pad.setChoice(!pad.enabled));
    field?.focus({ preventScroll: true });
  }
  return (
    <div className="game-controls">
      {pad.enabled && (
        <div
          role="group"
          aria-label="Phím Latin"
          className="latin-pad"
          onMouseDown={(event) => event.preventDefault()}
        >
          {[
            ...(tones ? ["12345"] : []),
            "qwertyuiop",
            "asdfghjkl",
            "zxcvbnm",
          ].map((row) => (
            <div key={row} className="key-row">
              {Array.from(row, (key) => (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  onClick={() => typeKey(key)}
                >
                  {key}
                </button>
              ))}
              {row === "zxcvbnm" && (
                <button
                  type="button"
                  className="backspace"
                  aria-label="Xóa ký tự"
                  disabled={disabled}
                  onClick={() => typeKey("")}
                >
                  <Delete />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="between below-entry">
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={switchLayout}
        >
          <Keyboard />
          {pad.enabled ? "Dùng phím máy" : "Bàn phím Latin"}
        </button>
        <button
          type="button"
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={onSkip}
        >
          Bỏ qua <SkipForward />
        </button>
      </div>
    </div>
  );
}
