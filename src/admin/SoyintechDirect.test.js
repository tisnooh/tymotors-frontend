import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import SoyintechDirect from './SoyintechDirect';
import { OrderDetail } from './Commerce';
import { adminApi } from './api';
import { toast } from 'sonner';

jest.mock('@/lib/api', () => ({ api: {} }));
jest.mock('./api', () => ({ ...jest.requireActual('./api'), adminApi: { get: jest.fn(), post: jest.fn(), put: jest.fn() } }));
jest.mock('sonner', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('react-router-dom', () => ({
  Link: ({ to, ...props }) => <a href={to} {...props}/>,
  useParams: () => ({ id: 'order-fixture' }),
}), { virtual: true });

let root, host, preview, writeText;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  host = document.createElement('div'); root = createRoot(host);
  writeText = jest.fn().mockResolvedValue();
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  preview = {
    provider: 'Soyintech', scope: 'manual_direct_supplier_draft', status: 'ready_for_manual_export',
    can_export: true, can_order: false, connected: false, sent: false,
    fingerprint: 'fixture-fingerprint', order_updated_at: '2026-12-04T10:00:00Z', blockers: [],
    warnings: [{ code: 'current_written_quote_required' }, { code: 'manual_transmission_only' }], recipient: { name: 'Nicy Lee', email: 'supplier@example.test' },
    draft: { subject: 'TY-FIXTURE quote', text: 'MR3BF2021, one pair. Quote required. No purchase authorized.' },
  };
  adminApi.get.mockImplementation(async () => preview);
  adminApi.post.mockImplementation(async () => ({ ...preview, exported: true }));
});
afterEach(() => { act(() => root.unmount()); delete navigator.clipboard; });

const button = text => [...host.querySelectorAll('button')].find(element => element.textContent === text);
async function prepare() {
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  await act(async () => button('Préparer le brouillon Soyintech').click());
}

test('opening the panel does not fetch, transmit, buy or change an order', async () => {
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  expect(adminApi.get).not.toHaveBeenCalled();
  expect(adminApi.post).not.toHaveBeenCalled();
  expect(adminApi.put).not.toHaveBeenCalled();
  expect(host.querySelector('textarea')).toBeNull();
  expect(host.textContent).toContain('Aucun message n’est envoyé');
});

test('blocked previews show real reasons and cannot be exported', async () => {
  preview = { ...preview, can_export: false, status: 'blocked', blockers: [{ code: 'test_order_excluded' }, { code: 'unsupported_sku', order_item_id: 'line-1' }] };
  await prepare();
  expect(adminApi.get).toHaveBeenCalledWith('orders/order-fixture/soyintech-direct');
  expect(host.querySelector('[role="alert"]').textContent).toContain('Commande de test');
  expect(host.querySelector('[role="alert"]').textContent).toContain('Article line-1');
  expect(button('Vérifier et copier le brouillon').disabled).toBe(true);
  expect(host.querySelector('textarea').readOnly).toBe(true);
  expect(host.textContent).toContain('Un devis écrit actuel doit confirmer');
  expect(host.textContent).not.toContain('current_written_quote_required');
  expect(adminApi.post).not.toHaveBeenCalled();
});

test('copy revalidates the exact snapshot and uses the returned draft without sending or updating status', async () => {
  await prepare();
  adminApi.post.mockResolvedValue({ ...preview, exported: true, draft: { subject: 'Revalidated quote', text: 'Current supplier reference and address.' } });
  await act(async () => button('Vérifier et copier le brouillon').click());
  expect(adminApi.post).toHaveBeenCalledWith('orders/order-fixture/soyintech-direct/export', {
    expected_updated_at: '2026-12-04T10:00:00Z', fingerprint: 'fixture-fingerprint', confirm_manual_export: true,
  });
  expect(writeText).toHaveBeenCalledWith('Revalidated quote\n\nCurrent supplier reference and address.');
  expect(toast.success).toHaveBeenCalledWith('Brouillon copié. Aucun message envoyé ni achat effectué.');
  expect(adminApi.put).not.toHaveBeenCalled();
  expect(host.textContent).toContain('Aucune connexion automatique au fournisseur');
});

test('stale preview cannot be copied and requires a fresh preparation', async () => {
  await prepare();
  adminApi.post.mockRejectedValue({ response: { status: 409, data: { detail: 'stale' } } });
  await act(async () => button('Vérifier et copier le brouillon').click());
  expect(writeText).not.toHaveBeenCalled();
  expect(toast.success).not.toHaveBeenCalled();
  expect(host.querySelector('[role="alert"]').textContent).toContain('Préparez à nouveau');
  expect(button('Vérifier et copier le brouillon').disabled).toBe(true);
});

test('failed preview stays actionable without a fabricated draft', async () => {
  adminApi.get.mockRejectedValue(new Error('Service indisponible'));
  await prepare();
  expect(host.querySelector('[role="alert"]').textContent).toBe('Service indisponible');
  expect(host.querySelector('textarea')).toBeNull();
  expect(button('Préparer le brouillon Soyintech').disabled).toBe(false);
});

test('clipboard failure never claims a copied or sent message', async () => {
  await prepare();
  writeText.mockRejectedValue(new Error('Permission denied'));
  await act(async () => button('Vérifier et copier le brouillon').click());
  expect(toast.success).not.toHaveBeenCalled();
  expect(host.querySelector('[role="alert"]').textContent).toContain('Sélectionnez le brouillon');
});

test('the existing admin order detail includes preparation while retaining exact totals and existing fields', async () => {
  const order = {
    id: 'order-fixture', order_number: 'TY-FIXTURE', updated_at: '2026-12-04T10:00:00Z', created_at: '2026-12-04T09:00:00Z',
    fulfillment_status: 'unfulfilled', payment_status: 'unpaid', subtotal_cents: 14900, shipping_amount_cents: 1495,
    total_cents: 16395, tax_amount_cents: 0, items: [{ id: 'line-1', sku: 'FIXTURE', product_name: 'Coques', quantity: 1, unit_amount_cents: 14900 }],
    returns: [], history: [],
  };
  adminApi.get.mockImplementation(async path => path === 'orders/order-fixture' ? order : preview);
  await act(async () => root.render(<OrderDetail/>));
  expect(host.textContent).toContain('163,95\u00a0€');
  expect(button('Exporter le récapitulatif (non facture)')).toBeDefined();
  expect(button('Préparer le brouillon Soyintech')).toBeDefined();
  expect(adminApi.get).not.toHaveBeenCalledWith('orders/order-fixture/soyintech-direct');
});
