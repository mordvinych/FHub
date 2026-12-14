import { useEffect, useRef } from 'react';

const TRAIL_COUNT = 6;

export function InteractiveCursor() {
  const glowRef = useRef<HTMLDivElement | null>(null);
  const trailRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) {
      return;
    }

    let mouseX = -200;
    let mouseY = -200;
    let glowX = -200;
    let glowY = -200;
    let visible = false;
    let rafId = 0;

    const trailPoints = Array.from({ length: TRAIL_COUNT }, () => ({
      x: -200,
      y: -200,
    }));

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        glowX = mouseX;
        glowY = mouseY;
        for (const p of trailPoints) {
          p.x = mouseX;
          p.y = mouseY;
        }
        visible = true;
      }
    };

    const handleMouseLeave = () => {
      visible = false;
    };

    const animate = () => {
      glowX += (mouseX - glowX) * 0.12;
      glowY += (mouseY - glowY) * 0.12;

      const isDark = document.documentElement.classList.contains('dark');

      if (glowRef.current) {
        glowRef.current.style.opacity = visible ? '1' : '0';
        glowRef.current.style.transform = `translate3d(${glowX}px, ${glowY}px, 0) translate(-50%, -50%)`;
        glowRef.current.style.background = isDark
          ? 'radial-gradient(circle, rgba(59,130,246,0.22) 0%, rgba(212,238,79,0.10) 42%, rgba(9,16,30,0) 72%)'
          : 'radial-gradient(circle, rgba(29,60,202,0.12) 0%, rgba(212,238,79,0.09) 42%, rgba(255,255,255,0) 72%)';
      }

      let prevX = mouseX;
      let prevY = mouseY;
      for (let i = 0; i < TRAIL_COUNT; i += 1) {
        const pt = trailPoints[i];
        pt.x += (prevX - pt.x) * (0.36 - i * 0.03);
        pt.y += (prevY - pt.y) * (0.36 - i * 0.03);
        prevX = pt.x;
        prevY = pt.y;

        const el = trailRefs.current[i];
        if (el) {
          const dist = Math.hypot(mouseX - pt.x, mouseY - pt.y);
          const fade = visible ? Math.min(0.68, dist / 45) * (1 - i / TRAIL_COUNT) : 0;
          el.style.opacity = fade.toFixed(2);
          el.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0) translate(-50%, -50%) scale(${1 - i * 0.12})`;
        }
      }

      rafId = window.requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-50 hidden overflow-hidden md:block">
      <div
        ref={glowRef}
        className="absolute top-0 left-0 h-64 w-64 rounded-full opacity-0 transition-opacity duration-300"
      />

      {Array.from({ length: TRAIL_COUNT }).map((_, idx) => (
        <div
          key={idx}
          ref={(el) => {
            trailRefs.current[idx] = el;
          }}
          className={`absolute top-0 left-0 h-2 w-2 rounded-full opacity-0 ${
            idx % 2 === 0
              ? 'bg-[#1D3CCA] dark:bg-[#60A5FA]'
              : 'bg-[#B9DB2B] dark:bg-[#D4EE4F]'
          }`}
        />
      ))}
    </div>
  );
}
