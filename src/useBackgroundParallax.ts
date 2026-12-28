import { useEffect } from 'react';

export function useBackgroundParallax(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    const motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (any-hover: hover) and (any-pointer: fine)');
    const root = document.documentElement;
    let frame: number | null = null;
    let x = 0;
    let y = 0;

    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      x = (event.clientX / window.innerWidth - 0.5) * 2;
      y = (event.clientY / window.innerHeight - 0.5) * 2;
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        root.style.setProperty('--parallax-x', `${x * 9}px`);
        root.style.setProperty('--parallax-y', `${y * 6}px`);
      });
    }

    function reset() {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      root.style.removeProperty('--parallax-x');
      root.style.removeProperty('--parallax-y');
    }

    function stop() {
      window.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', reset);
      window.removeEventListener('blur', reset);
      reset();
    }

    function update() {
      if (!motion.matches) {
        stop();
        return;
      }
      window.addEventListener('pointermove', move, { passive: true });
      root.addEventListener('pointerleave', reset);
      window.addEventListener('blur', reset);
    }

    update();
    motion.addEventListener('change', update);
    return () => {
      motion.removeEventListener('change', update);
      stop();
    };
  }, [enabled]);
}
