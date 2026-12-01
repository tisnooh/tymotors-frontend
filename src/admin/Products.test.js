import { productPayload } from './Products';
jest.mock('@/lib/api', () => ({ api: {} }));
jest.mock('react-router-dom', () => ({ Link: () => null }), { virtual: true });

test('standard price payload preserves cents on supplier cost and existing reference price', () => {
  const payload = productPayload({ price: 299, compare_at_price: null, status: 'draft', stock: 0, admin: { cost_price: 18.75 }, compatibilities: [] });
  expect(payload).toMatchObject({ price: 299, compare_at_price: null, status: 'draft', stock: 0, admin: { cost_price: 18.75 } });
});

test.each([29.99, 298, 300, 0, null])('noncompliant price %s cannot be submitted or silently rounded', price => {
  expect(() => productPayload({ price })).toThrow('montant entier en euros se terminant par 9');
});
