import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowUpRight,
  Bookmark,
  Calculator,
  Check,
  Compass,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  PiggyBank,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  TrendingUp,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import {
  confirmTwoFactorApi,
  createGoalApi,
  deleteCalculationApi,
  deleteGoalApi,
  deleteStrategyApi,
  disableTwoFactorApi,
  getCabinetOverviewApi,
  removeSavedDepositApi,
  setupTwoFactorApi,
  updateGoalApi,
  updateProfileApi,
} from '../api/auth';
import { DepositCard } from '../components/DepositCard';
import OtpCodeInput from '../components/OtpCodeInput';
import { isPasswordStrongEnough, PasswordStrengthBar } from '../components/PasswordStrengthBar';
import { SectionBadge } from '../components/SectionBadge';
import { useAuth } from '../context/AuthContext';
import type { CabinetOverview } from '../types/auth';
import { formatDateRu, formatRub } from '../utils/format';

type TabKey = 'profile' | 'deposits' | 'history' | 'goals';

export function CabinetPage() {
  const navigate = useNavigate();
  const {
    user,
    accessToken,
    loading: authLoading,
    changePassword,
    logout,
    logoutAll,
    refreshUser,
  } = useAuth();

  const [tab, setTab] = useState<TabKey>('profile');
  const [overview, setOverview] = useState<CabinetOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Profile form
  const [fullName, setFullName] = useState('');
  const [riskProfile, setRiskProfile] = useState('');
  const [incomeRub, setIncomeRub] = useState('');
  const [expensesRub, setExpensesRub] = useState('');

  // 2FA setup / disable state
  const [setupSecret, setSetupSecret] = useState<string | null>(null);
  const [setupQrUrl, setSetupQrUrl] = useState<string | null>(null);
  const [confirmCode, setConfirmCode] = useState('');
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Password change form
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdChangeCode, setPwdChangeCode] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);

  // Goal creation form
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');
  const [goalDate, setGoalDate] = useState('');

  const loadOverview = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await getCabinetOverviewApi(accessToken);
      setOverview(data);
      setFullName(data.user.full_name ?? '');
      setRiskProfile(data.profile.risk_profile ?? '');
      setIncomeRub(
        data.profile.monthly_income_rub !== null ? String(data.profile.monthly_income_rub) : '',
      );
      setExpensesRub(
        data.profile.monthly_expenses_rub !== null
          ? String(data.profile.monthly_expenses_rub)
          : '',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось загрузить кабинет');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!authLoading && accessToken) {
      void loadOverview();
    }
  }, [authLoading, accessToken, loadOverview]);

  if (!authLoading && !user) {
    return <Navigate to="/login" replace />;
  }

  const notify = (msg: string) => {
    setErrorMsg(null);
    setStatusMsg(msg);
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const updated = await updateProfileApi(accessToken, {
        full_name: fullName.trim() || null,
        risk_profile: riskProfile || null,
        monthly_income_rub: incomeRub ? Number(incomeRub) : null,
        monthly_expenses_rub: expensesRub ? Number(expensesRub) : null,
      });
      setOverview(updated);
      await refreshUser();
      notify('Профиль обновлён');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка обновления профиля');
    }
  };

  const handleStart2FA = async () => {
    if (!accessToken) return;
    setErrorMsg(null);
    try {
      const res = await setupTwoFactorApi(accessToken);
      setSetupSecret(res.secret);
      const qrDataUrl = await QRCode.toDataURL(res.otpauth_uri, {
        width: 200,
        margin: 1,
      });
      setSetupQrUrl(qrDataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось начать настройку 2FA');
    }
  };

  const handleConfirm2FA = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    if (confirmCode.length !== 6) {
      setErrorMsg('Введите 6-значный код из Google Authenticator');
      return;
    }
    setErrorMsg(null);
    try {
      await confirmTwoFactorApi(accessToken, confirmCode);
      setSetupSecret(null);
      setSetupQrUrl(null);
      setConfirmCode('');
      await loadOverview();
      await refreshUser();
      notify('Двухфакторная аутентификация включена');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Неверный код подтверждения');
    }
  };

  const handleDisable2FA = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    if (disableCode.length !== 6) {
      setErrorMsg('Введите 6-значный код из Google Authenticator');
      return;
    }
    setErrorMsg(null);
    try {
      await disableTwoFactorApi(accessToken, {
        password: disablePassword,
        code: disableCode,
      });
      setDisablePassword('');
      setDisableCode('');
      await loadOverview();
      await refreshUser();
      notify('Двухфакторная аутентификация отключена');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось отключить 2FA');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!overview) return;
    if (!isPasswordStrongEnough(newPwd)) {
      setErrorMsg('Новый пароль должен быть от 8 символов и содержать буквы и цифры');
      return;
    }
    if (overview.two_factor_enabled && pwdChangeCode.length !== 6) {
      setErrorMsg('Введите 6-значный код из Google Authenticator');
      return;
    }
    setErrorMsg(null);
    try {
      await changePassword(
        currentPwd,
        newPwd,
        overview.two_factor_enabled ? pwdChangeCode : undefined,
      );
      setCurrentPwd('');
      setNewPwd('');
      setPwdChangeCode('');
      notify('Пароль успешно изменён');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось изменить пароль');
    }
  };

  const handleLogoutAll = async () => {
    await logoutAll();
    navigate('/', { replace: true });
  };

  const handleCreateGoal = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setErrorMsg(null);
    try {
      await createGoalApi(accessToken, {
        title: goalTitle,
        target_amount_rub: Number(goalTarget),
        current_amount_rub: goalCurrent ? Number(goalCurrent) : 0,
        target_date: goalDate || null,
      });
      setGoalTitle('');
      setGoalTarget('');
      setGoalCurrent('');
      setGoalDate('');
      await loadOverview();
      notify('Финансовая цель добавлена');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось создать цель');
    }
  };

  const handleGoalAdd = async (goalId: string, nextAmount: number) => {
    if (!accessToken) return;
    try {
      await updateGoalApi(accessToken, goalId, { current_amount_rub: nextAmount });
      await loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка обновления цели');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const displayName = overview?.user.full_name || user?.email || '';
  const avatarLetter = displayName.trim().charAt(0).toUpperCase() || 'F';

  const riskOptions = [
    { id: 'conservative', label: 'Консервативный', level: 1 },
    { id: 'balanced', label: 'Сбалансированный', level: 2 },
    { id: 'dynamic', label: 'Динамический', level: 3 },
  ] as const;

  const riskLabelMap: Record<string, string> = {
    conservative: 'Консервативный',
    balanced: 'Сбалансированный',
    dynamic: 'Динамический',
  };

  const savedIncome = overview?.profile.monthly_income_rub;
  const savedExpenses = overview?.profile.monthly_expenses_rub;
  const savedCashflow =
    savedIncome !== null && savedIncome !== undefined
      ? savedIncome - (savedExpenses ?? 0)
      : null;

  const parsedIncome = Number(incomeRub) || 0;
  const parsedExpenses = Number(expensesRub) || 0;
  const draftCashflow = parsedIncome - parsedExpenses;
  const draftSavingsPct =
    parsedIncome > 0
      ? Math.max(0, Math.min(100, Math.round((draftCashflow / parsedIncome) * 100)))
      : null;

  const goalsCurrentTotal =
    overview?.financial_goals.reduce((sum, goal) => sum + goal.current_amount_rub, 0) ?? 0;
  const goalsTargetTotal =
    overview?.financial_goals.reduce((sum, goal) => sum + goal.target_amount_rub, 0) ?? 0;
  const goalsOverallPct =
    goalsTargetTotal > 0 ? Math.min(100, Math.round((goalsCurrentTotal / goalsTargetTotal) * 100)) : 0;

  const bestDepositRate = overview?.saved_deposits.length
    ? Math.max(...overview.saved_deposits.map((item) => item.deposit.rate_percent))
    : null;

  const historyCount =
    (overview?.strategy_results.length ?? 0) + (overview?.calculator_snapshots.length ?? 0);

  const sliceColors = ['#1D3CCA', '#3B82F6', '#D4EE4F', '#10B981', '#8B5CF6'];

  return (
    <div className="mx-auto max-w-[1380px] space-y-6 px-3 pt-6 pb-14 sm:px-5 sm:pt-10 lg:px-6">
      {/* Hero Banner */}
      <div className="animate-enter surface-card relative overflow-hidden rounded-[28px] p-6 sm:p-8">
        <div className="pointer-events-none absolute -top-20 right-10 h-56 w-56 rounded-full bg-[#1D3CCA]/10 blur-3xl dark:bg-[#2563EB]/25" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-64 rounded-full bg-[#D4EE4F]/20 blur-3xl dark:bg-[#D4EE4F]/10" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4 sm:items-center sm:gap-5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1D3CCA] to-[#2563EB] font-display text-2xl font-extrabold text-white shadow-lg shadow-[#1D3CCA]/25 sm:h-16 sm:w-16">
              {avatarLetter}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <SectionBadge label="Личный кабинет" />
                {overview?.profile.risk_profile && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#1D3CCA]/20 bg-[#1D3CCA]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#1D3CCA] dark:border-[#60A5FA]/30 dark:bg-[#2563EB]/20 dark:text-[#93C5FD]">
                    <TrendingUp className="h-3 w-3" />
                    {riskLabelMap[overview.profile.risk_profile] ?? overview.profile.risk_profile}
                  </span>
                )}
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                {displayName}
              </h1>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                overview?.two_factor_enabled
                  ? 'border-[#9EC21A] bg-[#D4EE4F]/35 text-slate-950 dark:border-[#D4EE4F]/50 dark:bg-[#D4EE4F]/15 dark:text-[#D4EE4F]'
                  : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-[#0B1325] dark:text-slate-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  overview?.two_factor_enabled ? 'bg-emerald-500 dark:bg-[#D4EE4F]' : 'bg-slate-400'
                }`}
              />
              <ShieldCheck className="h-4 w-4" />
              <span>{overview?.two_factor_enabled ? '2FA включена' : '2FA выключена'}</span>
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="btn-navy-outline inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Выйти</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      {!loading && overview && (
        <div className="animate-enter delay-1 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`surface-card surface-card-hover group rounded-2xl p-4 text-left sm:p-5 ${
              tab === 'profile'
                ? '!border-[#1D3CCA] ring-2 ring-[#1D3CCA]/20 dark:!border-[#3B82F6] dark:ring-[#3B82F6]/30'
                : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                  tab === 'profile'
                    ? 'bg-[#1D3CCA] text-white dark:bg-[#2563EB]'
                    : 'bg-[#1D3CCA]/10 text-[#1D3CCA] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]'
                }`}
              >
                <Wallet className="h-4 w-4" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1D3CCA] dark:text-slate-600 dark:group-hover:text-[#D4EE4F]" />
            </div>
            <div className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              Профиль · Свободно в месяц
            </div>
            <div className="mt-1 font-display text-xl font-extrabold text-slate-950 tabular-nums dark:text-white">
              {savedCashflow !== null ? formatRub(savedCashflow) : 'Не указано'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              {savedIncome ? `Доход: ${formatRub(savedIncome)}` : 'Заполните параметры бюджета'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTab('goals')}
            className={`surface-card surface-card-hover group rounded-2xl p-4 text-left sm:p-5 ${
              tab === 'goals'
                ? '!border-[#1D3CCA] ring-2 ring-[#1D3CCA]/20 dark:!border-[#D4EE4F]/70 dark:ring-[#D4EE4F]/25'
                : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                  tab === 'goals'
                    ? 'bg-[#D4EE4F] text-slate-950'
                    : 'bg-[#D4EE4F]/40 text-slate-900 dark:bg-[#D4EE4F]/15 dark:text-[#D4EE4F]'
                }`}
              >
                <PiggyBank className="h-4 w-4" />
              </div>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 tabular-nums dark:bg-white/10 dark:text-slate-200">
                {goalsOverallPct}%
              </span>
            </div>
            <div className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              Финансовые цели ({overview.financial_goals.length})
            </div>
            <div className="mt-1 font-display text-xl font-extrabold text-slate-950 tabular-nums dark:text-white">
              {formatRub(goalsCurrentTotal)}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
              <div
                style={{ width: `${goalsOverallPct}%` }}
                className="h-full rounded-full bg-[#1D3CCA] transition-all duration-300 dark:bg-[#D4EE4F]"
              />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTab('deposits')}
            className={`surface-card surface-card-hover group rounded-2xl p-4 text-left sm:p-5 ${
              tab === 'deposits'
                ? '!border-[#1D3CCA] ring-2 ring-[#1D3CCA]/20 dark:!border-[#3B82F6] dark:ring-[#3B82F6]/30'
                : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                  tab === 'deposits'
                    ? 'bg-[#1D3CCA] text-white dark:bg-[#2563EB]'
                    : 'bg-[#1D3CCA]/10 text-[#1D3CCA] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]'
                }`}
              >
                <Bookmark className="h-4 w-4" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1D3CCA] dark:text-slate-600 dark:group-hover:text-[#D4EE4F]" />
            </div>
            <div className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              Избранные вклады
            </div>
            <div className="mt-1 font-display text-xl font-extrabold text-slate-950 tabular-nums dark:text-white">
              {overview.saved_deposits.length}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              {bestDepositRate !== null ? `Лучшая ставка: ${bestDepositRate}%` : 'Нет сохранённых'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTab('history')}
            className={`surface-card surface-card-hover group rounded-2xl p-4 text-left sm:p-5 ${
              tab === 'history'
                ? '!border-[#1D3CCA] ring-2 ring-[#1D3CCA]/20 dark:!border-[#3B82F6] dark:ring-[#3B82F6]/30'
                : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                  tab === 'history'
                    ? 'bg-[#1D3CCA] text-white dark:bg-[#2563EB]'
                    : 'bg-[#1D3CCA]/10 text-[#1D3CCA] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]'
                }`}
              >
                <Calculator className="h-4 w-4" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1D3CCA] dark:text-slate-600 dark:group-hover:text-[#D4EE4F]" />
            </div>
            <div className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              Стратегии и расчёты
            </div>
            <div className="mt-1 font-display text-xl font-extrabold text-slate-950 tabular-nums dark:text-white">
              {historyCount}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              {overview.strategy_results.length} стратег. · {overview.calculator_snapshots.length} расч.
            </div>
          </button>
        </div>
      )}

      {statusMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-600 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {loading || !overview ? (
        <div className="surface-card rounded-3xl p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          Загрузка данных кабинета...
        </div>
      ) : tab === 'profile' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Profile form */}
          <form
            onSubmit={handleSaveProfile}
            className="surface-card space-y-5 rounded-[26px] p-6 sm:p-7 lg:col-span-6"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D3CCA]/10 text-[#1D3CCA] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]">
                <UserIcon className="h-5 w-5" />
              </div>
              <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                Профиль и финансовые параметры
              </h2>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Имя
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ваше имя"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none transition-all focus:border-[#1D3CCA] focus:bg-white focus:ring-2 focus:ring-[#1D3CCA]/15 dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325] dark:focus:ring-[#3B82F6]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Риск-профиль
              </label>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                {riskOptions.map((option) => {
                  const selected = riskProfile === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setRiskProfile(selected ? '' : option.id)}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        selected
                          ? 'border-[#1D3CCA] bg-[#1D3CCA]/8 ring-2 ring-[#1D3CCA]/15 dark:border-[#3B82F6] dark:bg-[#2563EB]/20 dark:ring-[#3B82F6]/25'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-white/10 dark:bg-[#09101E] dark:hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        {[1, 2, 3].map((dot) => (
                          <span
                            key={dot}
                            className={`h-1.5 w-4 rounded-full ${
                              dot <= option.level
                                ? selected
                                  ? 'bg-[#1D3CCA] dark:bg-[#D4EE4F]'
                                  : 'bg-slate-400 dark:bg-slate-500'
                                : 'bg-slate-200 dark:bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                      <div
                        className={`mt-2 text-xs font-bold ${
                          selected
                            ? 'text-[#1D3CCA] dark:text-white'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {option.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Доход в месяц (₽)
                </label>
                <input
                  type="number"
                  min={0}
                  value={incomeRub}
                  onChange={(e) => setIncomeRub(e.target.value)}
                  placeholder="120000"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 tabular-nums outline-none transition-all focus:border-[#1D3CCA] focus:bg-white focus:ring-2 focus:ring-[#1D3CCA]/15 dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325] dark:focus:ring-[#3B82F6]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Расходы в месяц (₽)
                </label>
                <input
                  type="number"
                  min={0}
                  value={expensesRub}
                  onChange={(e) => setExpensesRub(e.target.value)}
                  placeholder="70000"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 tabular-nums outline-none transition-all focus:border-[#1D3CCA] focus:bg-white focus:ring-2 focus:ring-[#1D3CCA]/15 dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325] dark:focus:ring-[#3B82F6]/20"
                />
              </div>
            </div>

            {parsedIncome > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#09101E]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-500 dark:text-slate-400">
                    Ежемесячный остаток
                  </span>
                  <span
                    className={`font-display font-bold tabular-nums ${
                      draftCashflow >= 0
                        ? 'text-[#1D3CCA] dark:text-[#D4EE4F]'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatRub(draftCashflow)}
                    {draftSavingsPct !== null ? ` (${draftSavingsPct}%)` : ''}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div
                    style={{ width: `${draftSavingsPct ?? 0}%` }}
                    className="h-full rounded-full bg-[#1D3CCA] transition-all duration-300 dark:bg-[#D4EE4F]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn-blue rounded-xl px-5 py-2.5 text-xs font-semibold"
            >
              Сохранить профиль
            </button>
          </form>

          {/* 2FA Card + Password Change */}
          <div className="space-y-6 lg:col-span-6">
            <div className="surface-card rounded-[26px] p-6 sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D3CCA] text-white dark:bg-[#2563EB]">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                      Двухфакторная аутентификация (2FA)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Google Authenticator
                    </p>
                  </div>
                </div>
              </div>

              {!overview.two_factor_enabled ? (
                <div className="mt-5 space-y-4">
                  {!setupSecret ? (
                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#09101E]">
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Статус защиты
                        </span>
                        <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-white/10 dark:text-slate-300">
                          Не подключена
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleStart2FA}
                        className="btn-lime rounded-xl px-5 py-2.5 text-xs font-bold"
                      >
                        Подключить 2FA
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#09101E]">
                      <div className="flex flex-col items-center gap-4 sm:flex-row">
                        {setupQrUrl && (
                          <img
                            src={setupQrUrl}
                            alt="QR-код для 2FA"
                            className="h-36 w-36 rounded-xl border border-slate-200 bg-white p-2"
                          />
                        )}
                        <div className="space-y-2 text-xs">
                          <span className="inline-block rounded-full bg-[#1D3CCA]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1D3CCA] dark:bg-[#2563EB]/20 dark:text-[#93C5FD]">
                            Шаг 1
                          </span>
                          <p className="font-medium text-slate-700 dark:text-slate-300">
                            Отсканируйте QR-код в Google Authenticator или введите ключ вручную:
                          </p>
                          <div className="flex items-center gap-2">
                            <code className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-[#1D3CCA] dark:border-white/15 dark:bg-[#0D1629] dark:text-[#D4EE4F]">
                              {setupSecret}
                            </code>
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard.writeText(setupSecret);
                                setCopiedSecret(true);
                                window.setTimeout(() => setCopiedSecret(false), 1800);
                              }}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-slate-950 dark:border-white/10 dark:bg-[#0D1629] dark:text-slate-300"
                              title="Скопировать ключ"
                            >
                              {copiedSecret ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      <form onSubmit={handleConfirm2FA} className="space-y-3 border-t border-slate-200 pt-3 dark:border-white/10">
                        <div className="flex items-center gap-2">
                          <span className="inline-block rounded-full bg-[#1D3CCA]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1D3CCA] dark:bg-[#2563EB]/20 dark:text-[#93C5FD]">
                            Шаг 2
                          </span>
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            Введите 6-значный код из Google Authenticator:
                          </span>
                        </div>
                        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                          <OtpCodeInput
                            size="sm"
                            value={confirmCode}
                            onChange={setConfirmCode}
                          />
                          <button
                            type="submit"
                            className="btn-blue rounded-xl px-4 py-2.5 text-xs font-semibold"
                          >
                            Подтвердить и включить
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleDisable2FA} className="mt-5 space-y-4">
                  <div className="flex items-center justify-between rounded-2xl border border-[#9EC21A]/50 bg-[#D4EE4F]/20 px-4 py-3 text-xs dark:border-[#D4EE4F]/30 dark:bg-[#D4EE4F]/10">
                    <span className="font-semibold text-slate-900 dark:text-[#D4EE4F]">
                      Защита Google Authenticator активна
                    </span>
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-[#D4EE4F]" />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Для отключения введите текущий пароль и код из Google Authenticator.
                  </p>
                  <div className="space-y-3">
                    <input
                      type="password"
                      required
                      value={disablePassword}
                      onChange={(e) => setDisablePassword(e.target.value)}
                      placeholder="Текущий пароль"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-950 outline-none focus:border-[#1D3CCA] focus:bg-white dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325]"
                    />
                    <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                      <OtpCodeInput
                        size="sm"
                        value={disableCode}
                        onChange={setDisableCode}
                      />
                      <button
                        type="submit"
                        className="btn-navy-outline rounded-xl px-4 py-2.5 text-xs font-semibold"
                      >
                        Отключить 2FA
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>

            {/* Password change card */}
            <form
              onSubmit={handleChangePassword}
              className="surface-card space-y-4 rounded-[26px] p-6 sm:p-7"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D3CCA]/10 text-[#1D3CCA] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                    Смена пароля
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {overview.two_factor_enabled
                      ? 'По текущему паролю и коду Google Authenticator'
                      : 'По текущему паролю аккаунта'}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="relative">
                  <input
                    type={showCurrentPwd ? 'text' : 'password'}
                    required
                    value={currentPwd}
                    onChange={(e) => setCurrentPwd(e.target.value)}
                    placeholder="Текущий пароль"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-3.5 text-xs text-slate-950 outline-none focus:border-[#1D3CCA] focus:bg-white dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPwd((prev) => !prev)}
                    aria-label={showCurrentPwd ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showCurrentPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={showNewPwd ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    placeholder="Новый пароль (от 8 симв.)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-3.5 text-xs text-slate-950 outline-none focus:border-[#1D3CCA] focus:bg-white dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((prev) => !prev)}
                    aria-label={showNewPwd ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showNewPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              {overview.two_factor_enabled && (
                <div className="space-y-2 pt-1">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Код из Google Authenticator:
                  </div>
                  <div className="flex justify-start">
                    <OtpCodeInput
                      size="sm"
                      value={pwdChangeCode}
                      onChange={setPwdChangeCode}
                    />
                  </div>
                </div>
              )}

              <PasswordStrengthBar password={newPwd} />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  className="btn-blue rounded-xl px-5 py-2.5 text-xs font-semibold"
                >
                  Обновить пароль
                </button>
                <button
                  type="button"
                  onClick={handleLogoutAll}
                  className="btn-navy-outline inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Выйти на всех устройствах</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : tab === 'deposits' ? (
        <section>
          {overview.saved_deposits.length === 0 ? (
            <div className="surface-card rounded-3xl p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1D3CCA]/10 text-[#1D3CCA] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]">
                <Bookmark className="h-5 w-5" />
              </div>
              <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
                Вы пока не сохранили ни одного вклада.
              </p>
              <Link
                to="/invest"
                className="btn-blue mt-4 inline-flex rounded-xl px-5 py-2.5 text-xs font-semibold"
              >
                Перейти в каталог вкладов
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {overview.saved_deposits.map((item) => (
                <div key={item.id} className="space-y-2">
                  <DepositCard
                    deposit={item.deposit}
                    isSaved
                    onToggleSave={async () => {
                      if (!accessToken) return;
                      await removeSavedDepositApi(accessToken, item.deposit_id);
                      await loadOverview();
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      ) : tab === 'history' ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Saved Strategies */}
          <div className="surface-card rounded-[26px] p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-950 dark:text-white">
                <Compass className="h-4 w-4 text-[#1D3CCA] dark:text-[#60A5FA]" />
                <span>Сохранённые стратегии</span>
              </h2>
              <Link
                to="/invest"
                className="text-xs font-semibold text-[#1D3CCA] hover:underline dark:text-[#60A5FA]"
              >
                Новый подбор
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {overview.strategy_results.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
                  Пока нет сохранённых стратегий.
                </p>
              ) : (
                overview.strategy_results.map((strat) => (
                  <div
                    key={strat.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#09101E]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-bold text-slate-950 dark:text-white">
                          {strat.profile_name}
                        </div>
                        <div className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          Сумма: {formatRub(strat.amount_rub)} · Горизонт: {strat.horizon_months}{' '}
                          мес. · {formatDateRu(strat.created_at)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!accessToken) return;
                          await deleteStrategyApi(accessToken, strat.id);
                          await loadOverview();
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                      {strat.allocation_json.map((slice, idx) => (
                        <div
                          key={slice.label}
                          style={{
                            width: `${slice.percent}%`,
                            backgroundColor: slice.color || sliceColors[idx % sliceColors.length],
                          }}
                        />
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {strat.allocation_json.map((slice, idx) => (
                        <span
                          key={slice.label}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-[#0D1629] dark:text-slate-300"
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: slice.color || sliceColors[idx % sliceColors.length],
                            }}
                          />
                          {slice.label}: <strong>{slice.percent}%</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Saved Calculations */}
          <div className="surface-card rounded-[26px] p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-950 dark:text-white">
                <Calculator className="h-4 w-4 text-[#1D3CCA] dark:text-[#60A5FA]" />
                <span>Сохранённые расчёты</span>
              </h2>
              <Link
                to="/calculator"
                className="text-xs font-semibold text-[#1D3CCA] hover:underline dark:text-[#60A5FA]"
              >
                Открыть калькулятор
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {overview.calculator_snapshots.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
                  Пока нет сохранённых расчётов.
                </p>
              ) : (
                overview.calculator_snapshots.map((calc) => (
                  <div
                    key={calc.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#09101E]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-slate-950 dark:text-white">
                          {calc.title}
                        </span>
                        <span className="rounded-full bg-[#1D3CCA]/10 px-2 py-0.5 text-[10px] font-bold text-[#1D3CCA] tabular-nums dark:bg-[#2563EB]/20 dark:text-[#93C5FD]">
                          {calc.annual_rate_percent}%
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        Старт {formatRub(calc.initial_amount_rub)} · +{formatRub(calc.monthly_contribution_rub)}/мес · {calc.term_months} мес.
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-[10px] uppercase text-slate-400">Итог</div>
                        <div className="font-display text-base font-extrabold text-[#1D3CCA] tabular-nums dark:text-[#D4EE4F]">
                          {formatRub(calc.final_total_rub)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!accessToken) return;
                          await deleteCalculationApi(accessToken, calc.id);
                          await loadOverview();
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Financial Goals */
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateGoal}
            className="surface-card space-y-4 rounded-[26px] p-6 lg:col-span-4"
          >
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-950 dark:text-white">
              <Plus className="h-4 w-4 text-[#1D3CCA] dark:text-[#D4EE4F]" />
              <span>Новая цель</span>
            </h2>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Название
              </label>
              <input
                type="text"
                required
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="Например: Подушка безопасности"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none focus:border-[#1D3CCA] focus:bg-white dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Целевая сумма (₽)
              </label>
              <input
                type="number"
                required
                min={1}
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="500000"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 tabular-nums outline-none focus:border-[#1D3CCA] focus:bg-white dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Уже накоплено (₽)
              </label>
              <input
                type="number"
                min={0}
                value={goalCurrent}
                onChange={(e) => setGoalCurrent(e.target.value)}
                placeholder="0"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 tabular-nums outline-none focus:border-[#1D3CCA] focus:bg-white dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Желаемая дата
              </label>
              <input
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none focus:border-[#1D3CCA] focus:bg-white dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6] dark:focus:bg-[#0B1325]"
              />
            </div>

            <button
              type="submit"
              className="btn-blue w-full rounded-xl px-5 py-2.5 text-xs font-semibold"
            >
              Создать цель
            </button>
          </form>

          <div className="space-y-4 lg:col-span-8">
            {overview.financial_goals.length === 0 ? (
              <div className="surface-card rounded-[26px] p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Целей пока нет. Добавьте первую финансовую цель слева.
              </div>
            ) : (
              overview.financial_goals.map((goal) => {
                const pct = Math.min(
                  100,
                  Math.round((goal.current_amount_rub / goal.target_amount_rub) * 100),
                );
                const remaining = Math.max(0, goal.target_amount_rub - goal.current_amount_rub);
                return (
                  <div key={goal.id} className="surface-card rounded-[22px] p-5 sm:p-6">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                            {goal.title}
                          </h3>
                          <span className="rounded-full bg-[#1D3CCA]/10 px-2.5 py-0.5 text-xs font-bold text-[#1D3CCA] tabular-nums dark:bg-[#D4EE4F]/15 dark:text-[#D4EE4F]">
                            {pct}%
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          {formatRub(goal.current_amount_rub)} из{' '}
                          {formatRub(goal.target_amount_rub)}
                          {remaining > 0 ? ` · Осталось ${formatRub(remaining)}` : ' · Цель достигнута'}
                          {goal.target_date ? ` · До ${formatDateRu(goal.target_date)}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleGoalAdd(goal.id, goal.current_amount_rub + 10000)
                          }
                          className="btn-lime rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums"
                        >
                          +10 000 ₽
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleGoalAdd(goal.id, goal.current_amount_rub + 50000)
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 tabular-nums transition-colors hover:border-[#1D3CCA]/40 hover:text-[#1D3CCA] dark:border-white/10 dark:bg-[#09101E] dark:text-slate-200 dark:hover:border-[#D4EE4F]/40 dark:hover:text-[#D4EE4F]"
                        >
                          +50 000 ₽
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!accessToken) return;
                            await deleteGoalApi(accessToken, goal.id);
                            await loadOverview();
                          }}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:border-rose-400 hover:text-rose-500 dark:border-white/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-[#1D3CCA] to-[#3B82F6] transition-all duration-300 dark:from-[#9EC21A] dark:to-[#D4EE4F]"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
