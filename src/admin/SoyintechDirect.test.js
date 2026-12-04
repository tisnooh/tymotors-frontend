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

let root, host, preview, notification, writeText;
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
  notification = { provider: 'Soyintech', recipient: 'supplier@example.test', enabled: false, route_validated: false, status: 'not_enabled', blockers: [], delivery: null, automatic_purchase: false };
  adminApi.get.mockImplementation(async path => path.endsWith('/soyintech-notification') ? notification : preview);
  adminApi.post.mockImplementation(async () => ({ ...preview, exported: true }));
});
afterEach(() => { act(() => root.unmount()); delete navigator.clipboard; });

const button = text => [...host.querySelectorAll('button')].find(element => element.textContent === text);
async function prepare() {
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  await act(async () => button('Préparer le brouillon Soyintech').click());
}

test('opening the panel reads notification status without preparing, sending, buying or changing an order', async () => {
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  expect(adminApi.get).toHaveBeenCalledWith('orders/order-fixture/soyintech-notification', {}, expect.any(AbortSignal));
  expect(adminApi.get).not.toHaveBeenCalledWith('orders/order-fixture/soyintech-direct');
  expect(adminApi.post).not.toHaveBeenCalled();
  expect(adminApi.put).not.toHaveBeenCalled();
  expect(host.querySelector('textarea')).toBeNull();
  expect(host.textContent).toContain('Cet outil prépare un brouillon sans l’envoyer');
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
  expect(host.textContent).toContain('Consultez l’état de notification ci-dessus');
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
  adminApi.get.mockImplementation(async path => {
    if (path.endsWith('/soyintech-notification')) return notification;
    throw new Error('Service indisponible');
  });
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
  adminApi.get.mockImplementation(async path => path === 'orders/order-fixture' ? order : path.endsWith('/soyintech-notification') ? notification : preview);
  await act(async () => root.render(<OrderDetail/>));
  expect(host.textContent).toContain('163,95\u00a0€');
  expect(button('Exporter le récapitulatif (non facture)')).toBeDefined();
  expect(button('Préparer le brouillon Soyintech')).toBeDefined();
  expect(adminApi.get).not.toHaveBeenCalledWith('orders/order-fixture/soyintech-direct');
});

test.each([
  ['not_enabled', 'Notification automatique désactivée'],
  ['not_eligible', 'Commande non éligible à la notification'],
  ['not_sent', 'Aucune notification enregistrée'],
  ['queued', 'Notification en attente d’envoi'],
  ['sent', 'Notification envoyée'],
  ['failed', 'Échec de la notification'],
])('notification %s is displayed as returned without treating it as supplier acceptance', async (status, label) => {
  notification.status = status;
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  const section = host.querySelector('[data-testid="soyintech-notification"]');
  expect(section.querySelector('[role="status"]').textContent).toBe(label);
  expect(section.textContent).toContain('pas l’acceptation de la commande');
  expect(adminApi.post).not.toHaveBeenCalled();
  expect(button('Retenter l’envoi')).toBeUndefined();
});

test('sent timestamp is factual and refresh only reads the status again', async () => {
  notification.status = 'sent'; notification.delivery = { sent_at: '2026-12-04T10:00:00Z' };
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  expect(host.textContent).toContain('Envoi enregistré le');
  await act(async () => button('Actualiser la notification').click());
  expect(adminApi.get).toHaveBeenCalledTimes(2);
  expect(adminApi.post).not.toHaveBeenCalled();
});

test('notification blockers explain the real route and payment conditions in French', async () => {
  notification.status = 'not_eligible'; notification.blockers = [{ code: 'supplier_route_not_validated' }, { code: 'verified_live_payment_required' }];
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  expect(host.textContent).toContain('Le circuit d’expédition directe doit encore être validé');
  expect(host.textContent).toContain('Un paiement Stripe réel et vérifié est nécessaire');
  expect(host.textContent).not.toContain('supplier_route_not_validated');
  expect(adminApi.post).not.toHaveBeenCalled();
});

test('unconfirmed shipping recipient is explained without substituting a billing name', async () => {
  notification.status = 'not_eligible'; notification.blockers = [{ code: 'shipping_recipient_not_confirmed' }];
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  expect(host.querySelector('[data-testid="soyintech-notification"]').textContent).toContain('Le nom du destinataire de livraison n’est pas confirmé.');
  expect(host.textContent).not.toContain('shipping_recipient_not_confirmed');
  expect(adminApi.post).not.toHaveBeenCalled();
});

test('retry appears only for a confirmed retryable failure and revalidates the log version', async () => {
  notification.status = 'failed';
  notification.delivery = { status: 'failed', updated_at: '2026-12-04T12:00:00Z', can_retry: true, error_message: 'Envoi fournisseur échoué.' };
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  expect(host.querySelector('[role="alert"]').textContent).toBe('Envoi fournisseur échoué.');
  adminApi.post.mockImplementation(async () => { notification = { ...notification, status: 'queued', delivery: { ...notification.delivery, can_retry: false } }; return notification; });
  await act(async () => button('Retenter l’envoi').click());
  expect(adminApi.post).toHaveBeenCalledWith('orders/order-fixture/soyintech-notification/retry', { expected_log_updated_at: '2026-12-04T12:00:00Z', confirm_retry: true });
  expect(host.querySelector('[data-testid="soyintech-notification"] [role="status"]').textContent).toBe('Notification en attente d’envoi');
  expect(toast.success).not.toHaveBeenCalled();
  expect(button('Retenter l’envoi')).toBeUndefined();
});

test('queued or uncertain deliveries never offer a second send', async () => {
  notification.status = 'queued'; notification.delivery = { can_retry: true };
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  expect(button('Retenter l’envoi')).toBeUndefined();
  notification = { ...notification, status: 'failed', delivery: { can_retry: false } };
  await act(async () => button('Actualiser la notification').click());
  expect(button('Retenter l’envoi')).toBeUndefined();
  expect(adminApi.post).not.toHaveBeenCalled();
});

test('status lookup failures have a retry without inventing a delivery state', async () => {
  adminApi.get.mockRejectedValue({ response: { status: 401 } });
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  expect(host.querySelector('[role="alert"]').textContent).toContain('Session expirée');
  expect(host.textContent).not.toContain('Notification envoyée');
  expect(adminApi.post).not.toHaveBeenCalled();
});

test('a concurrent or rejected retry refreshes the status and never claims an email was sent', async () => {
  notification.status = 'failed'; notification.delivery = { updated_at: '2026-12-04T12:00:00Z', can_retry: true };
  await act(async () => root.render(<SoyintechDirect orderId="order-fixture"/>));
  adminApi.post.mockRejectedValue({ response: { status: 409, data: { detail: 'État modifié : rechargez la notification.' } } });
  await act(async () => button('Retenter l’envoi').click());
  expect(host.textContent).toContain('État modifié : rechargez la notification.');
  expect(host.textContent).not.toContain('Notification envoyée');
  expect(toast.success).not.toHaveBeenCalled();
});
