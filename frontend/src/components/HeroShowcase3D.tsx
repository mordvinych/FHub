import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';

export function HeroShowcase3D() {
  const [quizPick, setQuizPick] = useState<'a' | 'b'>('a');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const backWindowRef = useRef<HTMLDivElement | null>(null);
  const lessonCardRef = useRef<HTMLDivElement | null>(null);
  const quizCardRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) {
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let isInside = false;
    let rafId = 0;

    const resetStyles = () => {
      if (sceneRef.current) sceneRef.current.style.transform = '';
      if (backWindowRef.current) backWindowRef.current.style.transform = '';
      if (lessonCardRef.current) lessonCardRef.current.style.transform = '';
      if (quizCardRef.current) quizCardRef.current.style.transform = '';
      if (sheenRef.current) sheenRef.current.style.background = '';
    };

    const tick = () => {
      const ease = isInside ? 0.16 : 0.12;
      currentX += (targetX - currentX) * ease;
      currentY += (targetY - currentY) * ease;

      if (!isInside && Math.abs(currentX) < 0.004 && Math.abs(currentY) < 0.004) {
        currentX = 0;
        currentY = 0;
        resetStyles();
        rafId = 0;
        return;
      }

      const rotateY = currentX * 6; // subtle crisp hover tilt
      const rotateX = -currentY * 5;

      if (sceneRef.current) {
        sceneRef.current.style.transform = `perspective(1400px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      }

      if (backWindowRef.current) {
        const tx = Math.round(currentX * 5);
        const ty = Math.round(currentY * 5);
        backWindowRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0px)`;
      }

      if (lessonCardRef.current) {
        const tx = Math.round(currentX * 14);
        const ty = Math.round(currentY * 11);
        lessonCardRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0px)`;
      }

      if (quizCardRef.current) {
        const tx = Math.round(currentX * 20);
        const ty = Math.round(currentY * 15);
        quizCardRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0px)`;
      }

      if (sheenRef.current) {
        const px = 50 + currentX * 35;
        const py = 50 + currentY * 35;
        sheenRef.current.style.background = `radial-gradient(circle at ${px.toFixed(0)}% ${py.toFixed(0)}%, rgba(59,130,246,0.14) 0%, rgba(212,238,79,0.08) 38%, transparent 70%)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      // Normalized -1..1 from center
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));
      isInside = true;
      startLoop();
    };

    const handleMouseLeave = () => {
      isInside = false;
      targetX = 0;
      targetY = 0;
      startLoop();
    };

    container.addEventListener('mousemove', handleMouseMove, { passive: true });
    container.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mouseleave', handleMouseLeave);
      resetStyles();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="animate-enter delay-2 relative mx-auto w-full max-w-[590px] py-6 lg:col-span-6 lg:py-8"
    >
      {/* Dynamic ambient glow behind 3D stack */}
      <div className="pointer-events-none absolute inset-4 rounded-full bg-[#2563EB]/14 blur-3xl dark:bg-[#2563EB]/28" />

      {/* Layered Interactive Scene */}
      <div ref={sceneRef} className="relative">
        {/* Back macOS window */}
        <div
          ref={backWindowRef}
          className="surface-card relative ml-auto w-[92%] overflow-hidden rounded-2xl p-5 shadow-[0_24px_55px_-20px_rgba(15,23,42,0.18)] dark:shadow-[0_30px_65px_-20px_rgba(0,0,0,0.8)]"
        >
          <div ref={sheenRef} className="pointer-events-none absolute inset-0" />

          <div className="relative flex items-center gap-2 border-b border-slate-100 pb-3.5 dark:border-white/[0.08]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
            <span className="ml-2 text-[11px] font-medium text-slate-400">
              Рост капитала · FHub Analytics
            </span>
          </div>

          <div className="relative grid grid-cols-12 pt-4">
            <div className="col-span-4 border-r border-slate-100 pr-3 dark:border-white/[0.08]">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Портфель
              </div>
              <div className="mt-1 font-display text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                +19.8%
              </div>
              <div className="mt-4 h-2 w-14 rounded bg-slate-100 dark:bg-white/10" />
              <div className="mt-2 h-2 w-20 rounded bg-slate-100 dark:bg-white/[0.06]" />
            </div>
            <div className="col-span-8 pl-3">
              <svg viewBox="0 0 240 140" className="h-44 w-full overflow-visible">
                <defs>
                  <linearGradient id="fhubBlueFillLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <line
                  x1="0"
                  y1="35"
                  x2="240"
                  y2="35"
                  className="stroke-slate-100 dark:stroke-white/[0.07]"
                />
                <line
                  x1="0"
                  y1="70"
                  x2="240"
                  y2="70"
                  className="stroke-slate-100 dark:stroke-white/[0.07]"
                />
                <line
                  x1="0"
                  y1="105"
                  x2="240"
                  y2="105"
                  className="stroke-slate-100 dark:stroke-white/[0.07]"
                />

                <path
                  d="M10,122 C45,105 62,82 95,88 C122,92 140,48 168,54 C192,58 212,26 230,10 L230,132 L10,132 Z"
                  fill="url(#fhubBlueFillLight)"
                />
                <path
                  d="M10,122 C45,105 62,82 95,88 C122,92 140,48 168,54 C192,58 212,26 230,10"
                  fill="none"
                  className="stroke-[#1D3CCA] dark:stroke-[#3B82F6]"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="230" cy="10" r="5" className="fill-[#1D3CCA] dark:fill-[#60A5FA]" />

                <path
                  d="M10,124 C45,115 70,96 98,100 C128,104 148,70 176,75 C200,80 214,52 230,36"
                  fill="none"
                  className="stroke-[#9EC21A] dark:stroke-[#D4EE4F]"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <circle
                  cx="230"
                  cy="36"
                  r="4.5"
                  fill="#D4EE4F"
                  stroke="#75940D"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Front-Left Floating Lesson Card */}
        <div
          ref={lessonCardRef}
          className="surface-card relative z-10 -mt-36 w-[60%] min-w-[235px] rounded-2xl p-4 shadow-[0_28px_55px_-18px_rgba(29,60,202,0.22)] transition-shadow duration-300 hover:border-[#1D3CCA]/45 hover:shadow-[0_32px_60px_-14px_rgba(29,60,202,0.34)] sm:-mt-40 sm:w-[55%] dark:shadow-[0_28px_60px_-16px_rgba(0,0,0,0.85)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Библиотека уроков:
            </span>
            <span className="rounded-md bg-[#D4EE4F] px-2 py-0.5 text-[10px] font-bold text-slate-900">
              Скоро
            </span>
          </div>
          <div className="mt-1 font-display text-xs font-bold text-slate-900 sm:text-sm dark:text-white">
            Модуль 1 • Риск и доходность
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
            <div className="h-full w-3/5 rounded-full bg-[#1D3CCA] dark:bg-[#3B82F6]" />
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 dark:border-white/10 dark:bg-[#0B1325]">
              <svg viewBox="0 0 80 38" className="h-9 w-full">
                <polyline
                  points="4,32 24,22 42,27 74,8"
                  fill="none"
                  className="stroke-[#1D3CCA] dark:stroke-[#3B82F6]"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="mt-1.5 h-1.5 w-10 rounded bg-slate-200 dark:bg-white/15" />
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 dark:border-white/10 dark:bg-[#0B1325]">
              <div className="flex h-9 items-end gap-1">
                <span className="h-3 flex-1 rounded-t bg-slate-200 dark:bg-[#2A3B5E]" />
                <span className="h-5 flex-1 rounded-t bg-slate-200 dark:bg-[#2A3B5E]" />
                <span className="h-4 flex-1 rounded-t bg-slate-200 dark:bg-[#2A3B5E]" />
                <span className="h-7 flex-1 rounded-t bg-[#1D3CCA] dark:bg-[#3B82F6]" />
                <span className="h-9 flex-1 rounded-t bg-[#D4EE4F]" />
              </div>
              <div className="mt-1.5 h-1.5 w-10 rounded bg-slate-200 dark:bg-white/15" />
            </div>
          </div>

          <Link
            to="/learn"
            className="btn-blue mt-3.5 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[11px] font-semibold"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>Смотреть уроки</span>
          </Link>
        </div>

        {/* Top-Right Floating Practice Quiz Card */}
        <div
          ref={quizCardRef}
          className="surface-card relative z-20 -mt-44 ml-auto w-[56%] min-w-[215px] rounded-2xl p-4 shadow-[0_32px_65px_-18px_rgba(15,23,42,0.22)] transition-shadow duration-300 hover:border-[#1D3CCA]/45 hover:shadow-[0_36px_70px_-14px_rgba(29,60,202,0.3)] sm:absolute sm:top-2 sm:right-0 sm:mt-0 sm:w-[45%] dark:shadow-[0_32px_65px_-16px_rgba(0,0,0,0.9)]"
        >
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Практикум:
          </div>
          <div className="mt-0.5 font-display text-xs font-bold text-slate-900 sm:text-sm dark:text-white">
            Что такое риск?
          </div>

          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={() => setQuizPick('a')}
              className={`w-full rounded-xl border px-3 py-2 text-left text-[11px] font-medium transition-all ${
                quizPick === 'a'
                  ? 'border-[#1D3CCA] bg-[#1D3CCA]/8 text-[#1D3CCA] shadow-[0_0_16px_rgba(29,60,202,0.16)] dark:border-[#3B82F6] dark:bg-[#2563EB]/20 dark:text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-white/10 dark:bg-[#0B1325] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              А. Вариант с большим разбросом
            </button>
            <button
              type="button"
              onClick={() => setQuizPick('b')}
              className={`w-full rounded-xl border px-3 py-2 text-left text-[11px] font-medium transition-all ${
                quizPick === 'b'
                  ? 'border-[#9EC21A] bg-[#D4EE4F]/25 text-slate-900 shadow-[0_0_16px_rgba(212,238,79,0.35)] dark:border-[#D4EE4F]/75 dark:bg-[#D4EE4F]/15 dark:text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-white/10 dark:bg-[#0B1325] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Б. Вариант с меньшим разбросом
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
