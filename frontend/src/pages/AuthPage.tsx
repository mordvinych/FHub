import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, User as UserIcon } from 'lucide-react';
import { resetPasswordWithTwoFactorApi } from '../api/auth';
import OtpCodeInput from '../components/OtpCodeInput';
import { isPasswordStrongEnough, PasswordStrengthBar } from '../components/PasswordStrengthBar';
import { SectionBadge } from '../components/SectionBadge';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, login, verifyTwoFactor, register } = useAuth();

  const initialMode = location.pathname === '/register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState('');

  // 2FA challenge state
  const [twoFactorToken, setTwoFactorToken] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');

  // Password reset via Google Authenticator state
  const [resetMode, setResetMode] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const routeMode = location.pathname === '/register' ? 'register' : 'login';
    setMode(routeMode);
    setResetMode(false);
    setTwoFactorToken(null);
    setTwoFactorCode('');
    setConfirmPassword('');
    setError(null);
    setNotice(null);
  }, [location.pathname]);

  if (user) {
    return <Navigate to="/cabinet" replace />;
  }

  const submitTwoFactor = async (code: string) => {
    if (!twoFactorToken || submitting) return;
    if (code.length !== 6) {
      setError('Введите 6-значный код из Google Authenticator');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await verifyTwoFactor(twoFactorToken, code);
      navigate('/cabinet', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Неверный код Google Authenticator');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (resetMode) {
      if (resetCode.length !== 6) {
        setError('Введите 6-значный код из Google Authenticator');
        return;
      }
      if (!isPasswordStrongEnough(resetNewPassword)) {
        setError('Пароль должен быть от 8 символов и содержать буквы и цифры');
        return;
      }
      setError(null);
      setNotice(null);
      setSubmitting(true);
      try {
        await resetPasswordWithTwoFactorApi({
          email,
          code: resetCode,
          new_password: resetNewPassword,
        });
        setResetMode(false);
        setMode('login');
        setPassword('');
        setResetCode('');
        setResetNewPassword('');
        setNotice('Пароль обновлён. Войдите с новым паролем.');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Не удалось сбросить пароль');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (twoFactorToken) {
      await submitTwoFactor(twoFactorCode);
      return;
    }

    if (mode === 'register') {
      if (!isPasswordStrongEnough(password)) {
        setError('Пароль должен быть от 8 символов и содержать буквы и цифры');
        return;
      }
      if (password !== confirmPassword) {
        setError('Пароли не совпадают');
        return;
      }
    }

    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      if (mode === 'register') {
        await register(email, password, fullName.trim() || undefined);
        navigate('/cabinet', { replace: true });
      } else {
        const res = await login(email, password);
        if (res.requires_2fa && res.two_factor_token) {
          setTwoFactorToken(res.two_factor_token);
        } else {
          navigate('/cabinet', { replace: true });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить вход');
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setResetMode(false);
    setTwoFactorToken(null);
    setTwoFactorCode('');
    setConfirmPassword('');
    setResetCode('');
    setError(null);
    setNotice(null);
  };

  return (
    <div className="mx-auto max-w-[1380px] px-3 pt-10 pb-16 sm:px-5 lg:px-6">
      <div className="relative mx-auto max-w-md">
        <div className="pointer-events-none absolute -top-10 left-1/2 h-52 w-72 -translate-x-1/2 rounded-full bg-[#1D3CCA]/12 blur-3xl dark:bg-[#2563EB]/20" />

        <div className="animate-enter relative text-center">
          <SectionBadge label="Личный кабинет" />
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-[34px] dark:text-white">
            {resetMode
              ? 'Сброс пароля'
              : twoFactorToken
                ? 'Подтверждение 2FA'
                : mode === 'login'
                  ? 'Вход в FHub'
                  : 'Создать аккаунт'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {resetMode
              ? 'Доступно для аккаунтов с включённым Google Authenticator.'
              : twoFactorToken
                ? 'Введите 6-значный код из Google Authenticator.'
                : mode === 'login'
                  ? 'Сохраняйте вклады, расчёты калькулятора, стратегии и финансовые цели.'
                  : 'Быстрая регистрация для доступа к личному кабинету и настройке 2FA.'}
          </p>
        </div>

        <div className="animate-enter delay-1 surface-card relative mt-7 overflow-hidden rounded-[28px] border border-slate-200/90 p-6 shadow-xl shadow-slate-900/[0.04] sm:p-8 dark:border-white/10 dark:shadow-black/35">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#1D3CCA] via-[#3B82F6] to-[#D4EE4F]" />

          {!twoFactorToken && !resetMode && (
            <div className="mb-6 grid grid-cols-2 rounded-2xl border border-slate-200 bg-slate-100/80 p-1.5 dark:border-white/10 dark:bg-[#0B1325]">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-xl py-2.5 text-xs font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-[#1D3CCA] text-white shadow-sm dark:bg-[#2563EB]'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Вход
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`rounded-xl py-2.5 text-xs font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-[#1D3CCA] text-white shadow-sm dark:bg-[#2563EB]'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Регистрация
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {resetMode ? (
              <>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Email аккаунта
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-4 pl-10 text-sm text-slate-950 outline-none transition-all focus:border-[#1D3CCA] focus:bg-white focus:ring-2 focus:ring-[#1D3CCA]/15 dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325] dark:focus:ring-[#3B82F6]/20"
                    />
                  </div>
                </div>

                <div className="space-y-2 py-1 text-center">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Код Google Authenticator
                  </div>
                  <OtpCodeInput
                    size="sm"
                    value={resetCode}
                    onChange={(val) => {
                      setResetCode(val);
                      if (error) setError(null);
                    }}
                    hasError={Boolean(error)}
                    disabled={submitting}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Новый пароль
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showResetPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      placeholder="Минимум 8 символов"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-11 pl-10 text-sm text-slate-950 outline-none transition-all focus:border-[#1D3CCA] focus:bg-white focus:ring-2 focus:ring-[#1D3CCA]/15 dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325] dark:focus:ring-[#3B82F6]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword((prev) => !prev)}
                      aria-label={showResetPassword ? 'Скрыть пароль' : 'Показать пароль'}
                      className="absolute top-1/2 right-2.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
                    >
                      {showResetPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <PasswordStrengthBar password={resetNewPassword} />
                </div>
              </>
            ) : twoFactorToken ? (
              <div className="space-y-4 py-1 text-center">
                <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1D3CCA]/20 bg-[#1D3CCA]/8 text-[#1D3CCA] dark:border-[#D4EE4F]/25 dark:bg-[#D4EE4F]/10 dark:text-[#D4EE4F]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Google Authenticator
                </div>
                <OtpCodeInput
                  value={twoFactorCode}
                  onChange={(val) => {
                    setTwoFactorCode(val);
                    if (error) setError(null);
                  }}
                  hasError={Boolean(error)}
                  disabled={submitting}
                  autoFocus
                  onComplete={(code) => {
                    void submitTwoFactor(code);
                  }}
                />
              </div>
            ) : (
              <>
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Имя
                    </label>
                    <div className="relative mt-1.5">
                      <UserIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Как к вам обращаться"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-4 pl-10 text-sm text-slate-950 outline-none transition-all focus:border-[#1D3CCA] focus:bg-white focus:ring-2 focus:ring-[#1D3CCA]/15 dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325] dark:focus:ring-[#3B82F6]/20"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Email
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-4 pl-10 text-sm text-slate-950 outline-none transition-all focus:border-[#1D3CCA] focus:bg-white focus:ring-2 focus:ring-[#1D3CCA]/15 dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325] dark:focus:ring-[#3B82F6]/20"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Пароль
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setResetMode(true);
                          setError(null);
                          setNotice(null);
                        }}
                        className="text-xs font-semibold text-[#1D3CCA] hover:underline dark:text-[#60A5FA]"
                      >
                        Забыли пароль?
                      </button>
                    )}
                  </div>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'register' ? 8 : 1}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'register' ? 'Минимум 8 символов' : 'Ваш пароль'}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-11 pl-10 text-sm text-slate-950 outline-none transition-all focus:border-[#1D3CCA] focus:bg-white focus:ring-2 focus:ring-[#1D3CCA]/15 dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325] dark:focus:ring-[#3B82F6]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                      className="absolute top-1/2 right-2.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {mode === 'register' && <PasswordStrengthBar password={password} />}
                </div>

                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Повторите пароль
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Повторите пароль"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-11 pl-10 text-sm text-slate-950 outline-none transition-all focus:border-[#1D3CCA] focus:bg-white focus:ring-2 focus:ring-[#1D3CCA]/15 dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325] dark:focus:ring-[#3B82F6]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={showConfirmPassword ? 'Скрыть пароль' : 'Показать пароль'}
                        className="absolute top-1/2 right-2.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {notice && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                {notice}
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-blue inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-60"
            >
              <span>
                {submitting
                  ? 'Проверка...'
                  : resetMode
                    ? 'Сбросить пароль'
                    : twoFactorToken
                      ? 'Подтвердить и войти'
                      : mode === 'login'
                        ? 'Войти'
                        : 'Зарегистрироваться'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>

            {(twoFactorToken || resetMode) && (
              <button
                type="button"
                onClick={() => {
                  setResetMode(false);
                  setTwoFactorToken(null);
                  setTwoFactorCode('');
                  setResetCode('');
                  setError(null);
                }}
                className="btn-navy-outline w-full rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                Назад ко входу
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
