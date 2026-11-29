import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

function Logo({ phase }) {
  return (
    <div className="relative overflow-hidden">
      <div
        aria-label="TYMotors"
        className="ty-display text-5xl md:text-7xl lg:text-8xl font-bold text-white"
        style={{ letterSpacing: '0.18em', animation: 'ty-intro-reveal 900ms cubic-bezier(.16,1,.3,1) both', fontSize: 'clamp(2rem, 8vw, 6rem)' }}
      >
        TYMOTORS
      </div>
      <div
        className="pointer-events-none absolute inset-y-0 w-1/2 opacity-0"
        style={{
          animation: phase >= 1 ? 'ty-intro-sweep 1100ms ease-in-out both' : 'none',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(225,6,0,0.55) 45%, rgba(255,26,18,0.85) 50%, rgba(225,6,0,0.55) 55%, transparent 100%)',
          mixBlendMode: 'screen',
        }}
      />
    </div>
  );
}

function progressScale(phase) {
  if (phase === 0) return 0.15;
  if (phase === 1) return 0.8;
  return 1;
}

export function Loader({ onDone }) {
  const [phase, setPhase] = useState(0); // 0: reveal, 1: sweep, 2: out
  const { t } = useTranslation();

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      const t0 = setTimeout(() => onDone?.(), 50);
      return () => clearTimeout(t0);
    }
    const t1 = setTimeout(() => setPhase(1), 650);
    const t2 = setTimeout(() => setPhase(2), 2200);
    const t3 = setTimeout(() => onDone?.(), 2800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onDone]);

  const isOut = phase === 2;

  return (
    <div
      data-testid="loader-overlay"
      className={`fixed inset-0 z-[100] bg-[#050608] flex items-center justify-center transition-opacity duration-[600ms] ${isOut ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      <style>{`
        @keyframes ty-intro-reveal {
          from { opacity: 0; transform: translateY(24px); filter: blur(8px); }
          to { opacity: 1; transform: translateY(0); filter: blur(0); }
        }
        @keyframes ty-intro-sweep {
          0% { opacity: 0; transform: translateX(-110%); }
          20%, 75% { opacity: .65; }
          100% { opacity: 0; transform: translateX(310%); }
        }
        @media (prefers-reduced-motion: reduce) {
          [data-testid="loader-overlay"] * { animation: none !important; transition: none !important; }
        }
      `}</style>
      <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 48%, rgba(225,6,0,.09), transparent 60%)' }} />
      <div className="absolute inset-0 ty-grid-lines opacity-[0.07]" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E10600]/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F2C94C]/30 to-transparent" />

      <div className="relative px-6 text-center">
        <Logo phase={phase} />
        <p className="mt-6 font-mono text-[10px] tracking-[0.4em] uppercase text-[#F2C94C]/70" style={{ animation: 'ty-intro-reveal 900ms 350ms both' }}>
          {t('loader.tagline')}
        </p>
        <div className="mt-6 mx-auto h-px w-40 bg-[#232B3A] overflow-hidden">
          <div
            className="h-full bg-[#E10600] origin-left"
            style={{ transform: `scaleX(${progressScale(phase)})`, transition: 'transform 1s cubic-bezier(.22,1,.36,1)', boxShadow: '0 0 12px rgba(225,6,0,.6)' }}
          />
        </div>
      </div>
    </div>
  );
}
