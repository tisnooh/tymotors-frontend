import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import AuthConfirm from './AuthConfirm';
import { AuthEmail } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { getCachedAccessToken } from '@/lib/authSession';

jest.mock('react-router-dom', () => {
  global.TextEncoder = require('util').TextEncoder;
  return jest.requireActual('react-router');
}, { virtual: true });
jest.mock('@/lib/api', () => ({ AuthEmail: { welcome: jest.fn() } }));
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { verifyOtp: jest.fn() } } }));

let host, root;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  host = document.createElement('div'); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); });

test('StrictMode consumes the OTP once and authenticates the single welcome request', async () => {
  supabase.auth.verifyOtp.mockResolvedValue({ data: { session: { access_token: 'confirmed-fixture' } }, error: null });
  AuthEmail.welcome.mockImplementation(async () => {
    expect(getCachedAccessToken()).toBe('confirmed-fixture');
    return { delivery: 'sent' };
  });
  await act(async () => root.render(<React.StrictMode><MemoryRouter initialEntries={['/auth/confirm?type=email&token_hash=fixture']}><AuthConfirm /></MemoryRouter></React.StrictMode>));
  expect(supabase.auth.verifyOtp).toHaveBeenCalledTimes(1);
  expect(AuthEmail.welcome).toHaveBeenCalledTimes(1);
  expect(host.textContent).toContain('Confirmation réussie');
});

test('an expired or rejected OTP never sends a welcome email', async () => {
  supabase.auth.verifyOtp.mockResolvedValue({ error: new Error('expired') });
  await act(async () => root.render(<MemoryRouter initialEntries={['/auth/confirm?type=email&token_hash=fixture']}><AuthConfirm /></MemoryRouter>));
  expect(host.textContent).toContain('Lien non valide');
  expect(AuthEmail.welcome).not.toHaveBeenCalled();
});

test('a verification network failure is displayed without consuming another OTP', async () => {
  supabase.auth.verifyOtp.mockRejectedValue(new Error('network'));
  await act(async () => root.render(<MemoryRouter initialEntries={['/auth/confirm?type=email&token_hash=fixture']}><AuthConfirm /></MemoryRouter>));
  expect(host.textContent).toContain('momentanément indisponible');
  expect(AuthEmail.welcome).not.toHaveBeenCalled();
});
