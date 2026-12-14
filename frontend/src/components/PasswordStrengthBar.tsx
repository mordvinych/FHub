export function isPasswordStrongEnough(password: string): boolean {
  if (password.length < 8) return false;
  if (new Set(password).size < 2) return false;
  return /[A-Za-zА-Яа-яЁё]/.test(password) && /\d/.test(password);
}

export function PasswordStrengthBar({ password }: { password: string }) {
  if (!password) return null;

  const hasMinLen = password.length >= 8;
  const hasLetter = /[A-Za-zА-Яа-яЁё]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasMixed =
    /[a-zа-яё]/.test(password) &&
    /[A-ZА-ЯЁ]/.test(password) &&
    (password.length >= 10 || /[^A-Za-zА-Яа-яЁё0-9]/.test(password));

  let score = 1;
  if (hasMinLen && hasLetter && hasDigit && new Set(password).size >= 2) {
    score = password.length >= 12 || hasMixed ? 3 : 2;
  }

  const label = score === 1 ? 'Слабый' : score === 2 ? 'Средний' : 'Надёжный';
  const barColor =
    score === 1
      ? 'bg-rose-500'
      : score === 2
        ? 'bg-[#1D3CCA] dark:bg-[#3B82F6]'
        : 'bg-emerald-500 dark:bg-[#D4EE4F]';
  const textColor =
    score === 1
      ? 'text-rose-600 dark:text-rose-400'
      : score === 2
        ? 'text-[#1D3CCA] dark:text-[#60A5FA]'
        : 'text-emerald-600 dark:text-[#D4EE4F]';

  return (
    <div className="mt-2 space-y-1.5">
      <div className="grid grid-cols-3 gap-1.5">
        {[1, 2, 3].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-colors ${
              step <= score ? barColor : 'bg-slate-200 dark:bg-white/10'
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-500 dark:text-slate-400">
          От 8 символов, буквы и цифры
        </span>
        <span className={`font-semibold ${textColor}`}>{label}</span>
      </div>
    </div>
  );
}
