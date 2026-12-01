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

test.each(['/', '/shop', '/product/example', '/cart', '/auth', '/account', '/unknown'])('public route %s stays behind the launch page', async (path) => {
  window.history.replaceState({}, '', path);
  await act(async () => root.render(<App />));
  expect(container.querySelector('h1').textContent).toBe('Bientôtdisponible.');
  expect(container.querySelector('img').getAttribute('src')).toBe('/tymotors-logo.png');
  expect(container.querySelector('a, button, form')).toBeNull();
  expect(document.title).toBe('TYMotors — Bientôt disponible');
  expect(document.querySelector('meta[name="robots"]').content).toBe('noindex, nofollow');
});

test('admin route still reaches its existing authenticated application', async () => {
  window.history.replaceState({}, '', '/admin/products');
  await act(async () => root.render(<App />));
  expect(container.querySelector('h1').textContent).toBe('Administration sécurisée');
});
