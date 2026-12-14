import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider, useAuth } from './AuthContext';
import { AuthEmail } from '@/lib/api';
import { loadSupabase } from '@/lib/supabaseLoader';
import { getCachedAccessToken } from '@/lib/authSession';
const mockAuth = { getSession: jest.fn().mockResolvedValue({ data: { session: null } }), onAuthStateChange: jest.fn().mockReturnValue({ data: { subscription: { unsubscribe: jest.fn() } } }), setSession: jest.fn().mockResolvedValue({ data: { session: { access_token: 'fixture' } } }), signUp: jest.fn() };
jest.mock('@/lib/supabaseLoader', () => ({ isSupabaseConfigured: true, loadSupabase: jest.fn(async () => ({ supabase: { auth: mockAuth } })) }));
jest.mock('@/lib/api', () => ({ AuthEmail: { login: jest.fn(), welcome: jest.fn() } }));
function Probe() { const { signIn } = useAuth(); return <button onClick={() => signIn('qa@example.com', 'synthetic')}>Connexion fixture</button>; }
beforeEach(() => {
  loadSupabase.mockResolvedValue({ supabase: { auth: mockAuth } });
  mockAuth.getSession.mockResolvedValue({ data: { session: null } });
  mockAuth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: jest.fn() } } });
});
test('connexion passe par la limite API et installe la session Supabase', async () => {
  const tokens = { access_token: 'access_fixture', refresh_token: 'refresh_fixture' };
  global.IS_REACT_ACT_ENVIRONMENT = true;
  loadSupabase.mockResolvedValue({ supabase: { auth: mockAuth } });
  mockAuth.getSession.mockResolvedValue({ data: { session: null } });
  mockAuth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: jest.fn() } } });
  mockAuth.setSession.mockResolvedValue({ data: { session: { access_token: 'fixture' } } });
  AuthEmail.login.mockResolvedValue(tokens);
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(<AuthProvider><Probe /></AuthProvider>));
    await act(async () => host.querySelector('button').click());
    expect(mockAuth.setSession).toHaveBeenCalledWith(tokens);
    expect(AuthEmail.login).toHaveBeenCalledWith('qa@example.com', 'synthetic');
  } finally { await act(async () => root.unmount()); }
});

test.each([true, false])('signup with immediate session=%s sends welcome only for a confirmed session', async (immediate) => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  const session = immediate ? { access_token: 'signup-fixture', user: { id: 'fixture', email_confirmed_at: '2026-12-11' } } : null;
  mockAuth.signUp.mockResolvedValue({ data: { session }, error: null });
  AuthEmail.welcome.mockImplementation(async () => {
    expect(getCachedAccessToken()).toBe('signup-fixture');
    return { delivery: 'sent' };
  });
  let signup;
  function SignupProbe() { signup = useAuth().signUp; return null; }
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(<AuthProvider><SignupProbe /></AuthProvider>));
    await act(async () => signup({ email: 'qa@example.test', password: 'synthetic', fullName: 'Test' }));
    expect(AuthEmail.welcome).toHaveBeenCalledTimes(immediate ? 1 : 0);
  } finally { await act(async () => root.unmount()); }
});

test('welcome delivery failure does not invalidate a successfully created account', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  mockAuth.signUp.mockResolvedValue({ data: { session: { access_token: 'signup-fixture' } }, error: null });
  AuthEmail.welcome.mockRejectedValue(new Error('Delivery unavailable'));
  let signup;
  function SignupProbe() { signup = useAuth().signUp; return null; }
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(<AuthProvider><SignupProbe /></AuthProvider>));
    let result;
    await act(async () => { result = await signup({ email: 'qa@example.test', password: 'synthetic', fullName: 'Test' }); });
    expect(result.session.access_token).toBe('signup-fixture');
  } finally { await act(async () => root.unmount()); }
});
