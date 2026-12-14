import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

// CRA's Jest resolver predates React Router's /dom package export.
jest.mock('react-router-dom', () => {
  global.TextEncoder = require('util').TextEncoder;
  return jest.requireActual('react-router');
}, { virtual: true });
jest.mock('@/contexts/AuthContext', () => ({ AuthProvider: ({ children }) => children }));
jest.mock('@/contexts/AppContext', () => ({ AppProvider: () => { throw new Error('Public store must stay closed'); } }));
jest.mock('@/admin/AdminApp', () => ({ __esModule: true, default: () => <h1>Administration sécurisée</h1> }));
jest.mock('@/pages/AuthPage', () => ({ __esModule: true, default: () => <h1>Connexion client</h1> }));
jest.mock('@/pages/AuthConfirm', () => ({ __esModule: true, default: () => <h1>Confirmation sécurisée</h1> }));
jest.mock('@/pages/ResetPassword', () => ({ __esModule: true, default: () => <h1>Nouveau mot de passe</h1> }));
jest.mock('@/pages/NewsletterAction', () => ({ __esModule: true, default: ({ action }) => <h1>Newsletter {action}</h1> }));
jest.mock('@/pages/Account', () => ({ __esModule: true, default: () => <h1>Compte client</h1> }));
jest.mock('@/pages/SupportPages', () => ({ TrackPage: () => <h1>Suivi client</h1>, ContactPage: () => <h1>Contact</h1> }));
jest.mock('@/pages/LegalPages', () => ({ WithdrawalPage: () => <h1>Rétractation</h1>, PrivacyPage: () => <h1>Confidentialité</h1>, TermsPage: () => <h1>Conditions</h1>, MentionsPage: () => <h1>Mentions</h1> }));
jest.mock('@/lib/i18n', () => ({}));
jest.mock('sonner', () => ({ Toaster: () => null }));

let root;
let container;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

test.each(['/', '/shop', '/product/example', '/cart', '/create-checkout-session', '/order-success', '/unknown'])('public route %s stays behind the launch page', async (path) => {
  window.history.replaceState({}, '', path);
  await act(async () => root.render(<App />));
  expect(container.querySelector('h1').textContent).toBe('Bientôtdisponible.');
  expect(container.querySelector('img').getAttribute('src')).toBe('/tymotors-logo.png');
  expect(container.querySelector('a, button, form')).toBeNull();
  expect(document.title).toBe('TYMotors — Bientôt disponible');
  expect(document.querySelector('meta[name="robots"]').content).toBe('noindex, nofollow');
});

test.each([
  ['/auth', 'Connexion client'], ['/forgot-password', 'Connexion client'],
  ['/auth/confirm?token_hash=fixture&type=email', 'Confirmation sécurisée'],
  ['/auth/reset', 'Nouveau mot de passe'], ['/reset-password', 'Nouveau mot de passe'],
  ['/newsletter/confirm?token=fixture', 'Newsletter confirm'],
  ['/newsletter/unsubscribe?token=fixture', 'Newsletter unsubscribe'],
  ['/account', 'Compte client'], ['/account/orders/fixture', 'Compte client'],
  ['/support/track', 'Suivi client'], ['/support/contact', 'Contact'],
  ['/support/returns', 'Rétractation'], ['/legal/withdrawal', 'Rétractation'],
  ['/legal/privacy', 'Confidentialité'], ['/legal/terms', 'Conditions'], ['/legal/mentions', 'Mentions'],
])('email/account route %s works without mounting the public store', async (path, title) => {
  window.history.replaceState({}, '', path);
  await act(async () => root.render(<App />));
  expect(container.querySelector('h1').textContent).toBe(title);
  expect(container.textContent).not.toContain('Bientôt');
  expect(document.querySelector('meta[name="robots"]').content).toBe('noindex, nofollow');
});

test('admin route still reaches its existing authenticated application', async () => {
  window.history.replaceState({}, '', '/admin/products');
  await act(async () => root.render(<App />));
  expect(container.querySelector('h1').textContent).toBe('Administration sécurisée');
});
