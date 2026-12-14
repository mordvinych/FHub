import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Moon, Sun, User as UserIcon, X } from 'lucide-react';
import fhubLogo from '../assets/fhub-logo.png';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface LayoutProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Обзор', badge: null },
  { to: '/invest', label: 'Каталог вкладов', badge: null },
  { to: '/calculator', label: 'Калькулятор', badge: null },
  { to: '/learn', label: 'Уроки', badge: 'Скоро' },
  { to: '/pricing', label: 'Тарифы', badge: null },
  { to: '/glossary', label: 'База знаний', badge: null },
];

export function Layout({ children }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  const handleLogoClick = () => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-white text-[#0F172A] transition-colors duration-300 dark:bg-[#09101E] dark:text-[#F1F5F9]">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] accent-glow" />

      {/* Sticky header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl transition-colors duration-300 dark:border-white/[0.08] dark:bg-[#0B1324]/88">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between px-3 sm:px-5 lg:px-6">
          {/* Brand logo: transparent in both light and dark themes */}
          <Link to="/" onClick={handleLogoClick} className="group flex items-center gap-3">
            <img
              src={fhubLogo}
              alt="FHub"
              className="h-6 w-auto object-contain transition-all duration-200 group-hover:scale-105 sm:h-7 dark:brightness-[2.25] dark:saturate-110 dark:drop-shadow-[0_0_14px_rgba(59,130,246,0.45)]"
            />
            <span className="hidden border-l border-slate-200 pl-3 text-[11px] font-medium text-slate-500 transition-colors group-hover:text-slate-800 xl:inline dark:border-white/15 dark:text-[#8E9AB0] dark:group-hover:text-white">
              Платформа финансовой грамотности
            </span>
          </Link>

          {/* Center links */}
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-[#1D3CCA]/8 text-[#1D3CCA] shadow-[0_0_16px_rgba(37,99,235,0.12)] dark:bg-blue-500/15 dark:text-[#60A5FA]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
                  }`
                }
              >
                <span>{item.label}</span>
                {item.badge && (
                  <span className="rounded-md bg-[#D4EE4F] px-1.5 py-0.5 text-[10px] font-bold text-[#0F172A]">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right controls: theme switch + account */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
              title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
              className="btn-navy-outline inline-flex h-9 w-9 items-center justify-center rounded-xl"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#D4EE4F]" />
              ) : (
                <Moon className="h-4 w-4 text-[#1D3CCA]" />
              )}
            </button>

            <Link
              to={user ? '/cabinet' : '/login'}
              className="btn-navy-outline hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold sm:inline-flex"
            >
              <UserIcon className="h-3.5 w-3.5 text-[#1D3CCA] dark:text-[#60A5FA]" />
              <span>{user ? 'Кабинет' : 'Войти'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 transition-colors hover:border-[#1D3CCA] md:hidden dark:border-white/15 dark:bg-white/[0.04] dark:text-white"
              aria-label="Открыть меню"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-3 py-3 md:hidden dark:border-white/10 dark:bg-[#0B1324]">
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'border border-[#1D3CCA]/25 bg-[#1D3CCA]/8 text-[#1D3CCA] dark:border-blue-500/35 dark:bg-blue-500/15 dark:text-[#60A5FA]'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.04] dark:hover:text-white'
                    }`
                  }
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="rounded-md bg-[#D4EE4F] px-2 py-0.5 text-[10px] font-bold text-[#0F172A]">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
              <NavLink
                to={user ? '/cabinet' : '/login'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'border border-[#1D3CCA]/25 bg-[#1D3CCA]/8 text-[#1D3CCA] dark:border-blue-500/35 dark:bg-blue-500/15 dark:text-[#60A5FA]'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.04] dark:hover:text-white'
                  }`
                }
              >
                <span>{user ? 'Личный кабинет' : 'Войти'}</span>
              </NavLink>
            </nav>
          </div>
        )}
      </header>

      <main className="relative z-10 flex-1">{children}</main>

      {/* Footer */}
      <footer className="relative z-10 mt-16 border-t border-slate-200 bg-slate-50 transition-colors duration-300 dark:border-white/[0.08] dark:bg-[#070D18]">
        <div className="mx-auto max-w-[1380px] px-3 py-10 sm:px-5 lg:px-6">
          <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 sm:flex-row sm:items-center dark:border-white/[0.08]">
            <div>
              <Link to="/" onClick={handleLogoClick} className="inline-block">
                <img
                  src={fhubLogo}
                  alt="FHub"
                  className="h-5 w-auto object-contain transition-transform duration-200 hover:scale-105 dark:brightness-[2.25] dark:saturate-110"
                />
              </Link>
              <p className="mt-2 text-xs text-slate-500 dark:text-[#7C8BA6]">
                Платформа финансовой грамотности, подбора стратегий и актуальных вкладов.
              </p>
            </div>
            <div className="flex flex-wrap gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
              <Link to="/invest" className="transition-colors hover:text-[#1D3CCA] dark:hover:text-white">
                Каталог вкладов
              </Link>
              <Link to="/learn" className="transition-colors hover:text-[#1D3CCA] dark:hover:text-white">
                Уроки (Скоро)
              </Link>
              <Link to="/calculator" className="transition-colors hover:text-[#1D3CCA] dark:hover:text-white">
                Калькулятор
              </Link>
              <Link to="/glossary" className="transition-colors hover:text-[#1D3CCA] dark:hover:text-white">
                База знаний
              </Link>
            </div>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-3 text-[11px] leading-relaxed text-slate-500 sm:flex-row sm:items-center dark:text-slate-500">
            <p>
              Не является индивидуальной инвестиционной рекомендацией (ИИР). Материалы платформы
              носят информационно-образовательный характер.
            </p>
            <p className="shrink-0">© {new Date().getFullYear()} FHub</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
