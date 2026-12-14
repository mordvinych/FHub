import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';

interface OtpCodeInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  hasError?: boolean;
  onComplete?: (code: string) => void;
  size?: 'md' | 'sm';
}

const OTP_LENGTH = 6;

export default function OtpCodeInput({
  value,
  onChange,
  disabled = false,
  autoFocus = false,
  hasError = false,
  onComplete,
  size = 'md',
}: OtpCodeInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: OTP_LENGTH }, (_, i) => value[i] ?? '');

  const emitCode = (nextDigits: string[]) => {
    const joined = nextDigits.join('').slice(0, OTP_LENGTH);
    onChange(joined);
    if (joined.length === OTP_LENGTH && onComplete) {
      onComplete(joined);
    }
  };

  const focusIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(OTP_LENGTH - 1, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      emitCode(next);
      return;
    }

    const next = [...digits];
    let cursor = index;
    for (const ch of clean) {
      if (cursor >= OTP_LENGTH) break;
      next[cursor] = ch;
      cursor += 1;
    }

    emitCode(next);
    if (cursor < OTP_LENGTH) {
      focusIndex(cursor);
    } else {
      inputRefs.current[OTP_LENGTH - 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      if (next[index]) {
        next[index] = '';
        emitCode(next);
      } else if (index > 0) {
        next[index - 1] = '';
        emitCode(next);
        focusIndex(index - 1);
      }
      return;
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusIndex(index - 1);
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      e.preventDefault();
      focusIndex(index + 1);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] ?? '');
    emitCode(next);
    focusIndex(Math.min(pasted.length, OTP_LENGTH - 1));
  };

  const boxClass =
    size === 'sm'
      ? 'h-11 w-10 rounded-xl text-base'
      : 'h-13 w-11 rounded-2xl text-lg sm:h-14 sm:w-12 sm:text-xl';

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-2.5">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          autoFocus={autoFocus && index === 0}
          disabled={disabled}
          value={digit}
          aria-label={`Цифра ${index + 1} кода подтверждения`}
          onChange={(e) => handleDigitChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={`${boxClass} border text-center font-display font-bold outline-none transition-all duration-150 ${
            hasError
              ? 'border-red-400 bg-red-50/70 text-red-700 focus:border-red-500 focus:ring-2 focus:ring-red-400/25 dark:border-red-500/50 dark:bg-red-500/10 dark:text-red-200'
              : digit
                ? 'border-[#1D3CCA] bg-white text-slate-950 shadow-sm focus:ring-2 focus:ring-[#1D3CCA]/20 dark:border-[#D4EE4F]/60 dark:bg-[#0B1325] dark:text-white dark:focus:border-[#D4EE4F] dark:focus:ring-[#D4EE4F]/20'
                : 'border-slate-200 bg-slate-50 text-slate-950 focus:border-[#1D3CCA] focus:bg-white focus:ring-2 focus:ring-[#1D3CCA]/20 dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325] dark:focus:ring-[#3B82F6]/25'
          } disabled:cursor-not-allowed disabled:opacity-60`}
        />
      ))}
    </div>
  );
}
