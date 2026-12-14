import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import AuthPage from './AuthPage';
import { AuthEmail } from '@/lib/api';

jest.mock('react-router-dom', () => {
  global.TextEncoder = require('util').TextEncoder;
  return jest.requireActual('react-router');
}, { virtual: true });
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null, configured: true }) }));
jest.mock('@/lib/api', () => ({ AuthEmail: { resend: jest.fn() } }));

let host, root;
beforeEach(() => { global.IS_REACT_ACT_ENVIRONMENT = true; jest.clearAllMocks(); host = document.createElement('div'); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); });

async function submitConfirmation() {
  await act(async () => root.render(<MemoryRouter initialEntries={['/auth?mode=confirm']}><AuthPage /></MemoryRouter>));
  expect(host.querySelector('input[type="password"]')).toBeNull();
  await act(async () => host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
}

test('confirmation resend is available without requesting a password', async () => {
  AuthEmail.resend.mockResolvedValue({ accepted: true });
  await submitConfirmation();
  expect(AuthEmail.resend).toHaveBeenCalledTimes(1);
  expect(host.querySelector('[role="status"]').textContent).toContain('Si cette adresse attend une confirmation');
});

test('provider refusal does not falsely announce that a confirmation was sent', async () => {
  AuthEmail.resend.mockRejectedValue({ response: { status: 429, data: {} } });
  await submitConfirmation();
  expect(host.querySelector('[role="alert"]').textContent).toContain('Trop de demandes');
  expect(host.querySelector('[role="status"]')).toBeNull();
});
