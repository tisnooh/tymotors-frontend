import React from 'react';
import { responsiveImageProps } from '@/lib/image';
import './ComingSoon.css';

const launchPhoto = responsiveImageProps(
  'https://images.unsplash.com/photo-1762314907955-b7c1e11a8782?auto=format&fit=crop&w=2200&q=88',
  [640, 960, 1440, 1920], '100vw', 85,
);

export default function ComingSoon() {
  React.useEffect(() => {
    document.title = 'TYMotors — Bientôt disponible';
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = 'noindex, nofollow';
  }, []);

  return (
    <div className="ty-coming-soon">
      <header className="ty-coming-soon__header">
        <img src="/tymotors-logo.png" alt="TYMotors" width="386" height="61" />
        <span className="ty-coming-soon__status"><span aria-hidden="true" />En préparation</span>
      </header>
      <img {...launchPhoto} className="ty-coming-soon__photo" alt="" aria-hidden="true" fetchPriority="high" decoding="async" />
      <div className="ty-coming-soon__shade" aria-hidden="true" />
      <main className="ty-coming-soon__main">
        <p className="ty-coming-soon__eyebrow">Performance. Technologie. Identité.</p>
        <h1>Bientôt<span>disponible.</span></h1>
        <div className="ty-coming-soon__line" aria-hidden="true" />
        <p className="ty-coming-soon__description">Nous préparons les derniers détails de votre future boutique de pièces et accessoires automobiles.</p>
        <p className="ty-coming-soon__invitation">L’univers TYMotors arrive. À très bientôt.</p>
      </main>
      <footer className="ty-coming-soon__footer">
        <span>TYMotors</span>
        <span>Le sens du détail.</span>
      </footer>
    </div>
  );
}
