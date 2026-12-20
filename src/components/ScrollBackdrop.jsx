import { useEffect } from 'react';

const paletteStops = [
  [0.95, 0.62, 0.94],
  [0.30, 0.58, 1.00],
  [0.23, 1.00, 0.58],
  [0.86, 0.34, 0.97],
  [1.00, 0.72, 0.41],
];

const colorStrengths = ['--red-strength', '--green-strength', '--blue-strength'];

export default function ScrollBackdrop({ siteRef }) {
  useEffect(() => {
    const site = siteRef.current;
    const scrollRoot = document.scrollingElement;
    if (!site || !scrollRoot) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    function updateBackdrop() {
      frame = 0;
      const scrollRange = Math.max(1, scrollRoot.scrollHeight - scrollRoot.clientHeight);
      const progress = Math.min(1, Math.max(0, scrollRoot.scrollTop / scrollRange));
      site.style.setProperty('--page-scroll', progress.toFixed(4));

      const last = paletteStops.length - 1;
      const position = reducedMotion.matches ? 0 : progress * last;
      const index = Math.floor(position);
      const blend = position - index;
      const from = paletteStops[index];
      const to = paletteStops[Math.min(index + 1, last)];

      colorStrengths.forEach((strength, channel) => {
        site.style.setProperty(strength, (from[channel] + (to[channel] - from[channel]) * blend).toFixed(3));
      });
    }

    function scheduleUpdate() {
      if (!frame) frame = window.requestAnimationFrame(updateBackdrop);
    }

    const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(scheduleUpdate) : null;
    resizeObserver?.observe(site);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    reducedMotion.addEventListener('change', scheduleUpdate);
    updateBackdrop();

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      reducedMotion.removeEventListener('change', scheduleUpdate);
      resizeObserver?.disconnect();
    };
  }, [siteRef]);

  return (
    <div className="scroll-backdrop" aria-hidden="true">
      <div className="backdrop-red" />
      <div className="backdrop-green" />
      <div className="backdrop-blue" />
    </div>
  );
}
